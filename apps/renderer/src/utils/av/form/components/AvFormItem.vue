<script setup lang="ts">
import {
  computed,
  inject,
  nextTick,
  onBeforeUnmount,
  onMounted,
  provide,
  reactive,
  ref,
  useId,
  useSlots,
  watch,
} from 'vue';
import type { CSSProperties } from 'vue';
import { refDebounced } from '@vueuse/core';
import AsyncValidator from 'async-validator';
import type { RuleItem } from 'async-validator';
import { formContextKey, formItemContextKey } from '../constants';
import type { ComponentSize, FormItemValidateState } from '../constants';
import { useFormSize } from '../hooks';
import type {
  Arrayable,
  FormItemContext,
  FormItemProps,
  FormItemRule,
  FormValidateFailure,
} from '../types';
import {
  addUnit,
  cloneDeep,
  ensureArray,
  getProp,
  isRecord,
  isValidateErrorList,
  isValidateFieldsError,
} from '../utils';
import AvLabelWrap from './AvLabelWrap.vue';

defineOptions({ name: 'AvFormItem' });

const {
  label,
  labelWidth,
  labelPosition = '',
  prop,
  required = undefined,
  rules,
  error,
  validateStatus,
  for: forProp,
  inlineMessage = undefined,
  showMessage = true,
  size,
} = defineProps<FormItemProps>();

const slots = useSlots();
const formContext = inject(formContextKey, undefined);
const parentFormItemContext = inject(formItemContextKey, undefined);

const _size = useFormSize(undefined, { formItem: false });
const labelId = useId();
const inputIds = ref<string[]>([]);

const validateState = ref<FormItemValidateState>('');
const validateStateDebounced = refDebounced(validateState, 100);
const validateMessage = ref('');
const formItemRef = ref<HTMLDivElement>();

let initialValue: unknown = undefined;
let isResettingField = false;

type ResolvedLabelPosition = 'left' | 'right' | 'top';
type ResolvedSize = Exclude<ComponentSize, ''>;

const resolveSize = (value: ComponentSize): ResolvedSize =>
  value === 'large' || value === 'small' ? value : 'default';

const ROOT_MARGIN_CLASSES: Record<ResolvedSize, string> = {
  large: 'mb-[22px]',
  default: 'mb-[18px]',
  small: 'mb-[18px]',
};

const HORIZONTAL_LABEL_CLASSES: Record<ResolvedSize, string> = {
  large: 'h-10 leading-10 text-sm',
  default: 'h-8 leading-8 text-sm',
  small: 'h-6 leading-6 text-xs',
};

const TOP_LABEL_CLASSES: Record<ResolvedSize, string> = {
  large: 'mb-3 leading-[22px] text-sm',
  default: 'mb-2 leading-[22px] text-sm',
  small: 'mb-1 leading-[20px] text-xs',
};

const CONTENT_SIZE_CLASSES: Record<ResolvedSize, string> = {
  large: 'leading-10 text-sm',
  default: 'leading-8 text-sm',
  small: 'leading-6 text-xs',
};

const ERROR_PADDING_CLASSES: Record<ResolvedSize, string> = {
  large: 'pt-1',
  default: 'pt-0.5',
  small: 'pt-0.5',
};

const sizeKey = computed<ResolvedSize>(() => resolveSize(_size.value));

const resolvedLabelPosition = computed<ResolvedLabelPosition>(
  () => labelPosition || formContext?.labelPosition || 'right',
);

const labelStyle = computed<CSSProperties>(() => {
  if (resolvedLabelPosition.value === 'top') return {};
  const width = addUnit(labelWidth ?? formContext?.labelWidth);
  return { width };
});

const isNested = Boolean(parentFormItemContext);

const contentStyle = computed<CSSProperties>(() => {
  if (resolvedLabelPosition.value === 'top' || formContext?.inline) {
    return {};
  }
  if (!label && !labelWidth && isNested) {
    return {};
  }
  const width = addUnit(labelWidth ?? formContext?.labelWidth);
  if (!label && !slots.label) {
    return { marginLeft: width };
  }
  return {};
});

const propString = computed<string>(() => {
  if (!prop) return '';
  return Array.isArray(prop) ? prop.join('.') : prop;
});

const hasLabel = computed<boolean>(() => Boolean(label || slots.label));

const labelFor = computed<string | undefined>(
  () => forProp ?? (inputIds.value.length === 1 ? inputIds.value[0] : undefined),
);

const isGroup = computed<boolean>(() => !labelFor.value && hasLabel.value);

const fieldValue = computed<unknown>(() => {
  const currentModel = formContext?.model;
  if (!currentModel || !prop) return undefined;
  return getProp(currentModel, prop).value;
});

const normalizedRules = computed<FormItemRule[]>(() => {
  const normalized: FormItemRule[] = [];

  if (rules) {
    normalized.push(...ensureArray(rules));
  }

  const formRules = formContext?.rules;
  if (formRules && prop) {
    const matchedRules = getProp<Arrayable<FormItemRule> | undefined>(formRules, prop).value;
    if (matchedRules) {
      normalized.push(...ensureArray(matchedRules));
    }
  }

  if (required !== undefined) {
    const requiredRules = normalized
      .map((rule, index) => [rule, index] as const)
      .filter(([rule]) => 'required' in rule);

    if (requiredRules.length > 0) {
      for (const [rule, index] of requiredRules) {
        if (rule.required === required) continue;
        normalized[index] = { ...rule, required };
      }
    } else {
      normalized.push({ required });
    }
  }

  return normalized;
});

const validateEnabled = computed<boolean>(() => normalizedRules.value.length > 0);

const getFilteredRule = (trigger: string): RuleItem[] => {
  return normalizedRules.value
    .filter((rule) => {
      if (!rule.trigger || !trigger) return true;
      return Array.isArray(rule.trigger)
        ? rule.trigger.includes(trigger)
        : rule.trigger === trigger;
    })
    .map((rule) => {
      const { trigger: _trigger, ...ruleWithoutTrigger } = rule;
      return ruleWithoutTrigger;
    });
};

const isRequired = computed<boolean>(() =>
  normalizedRules.value.some((rule) => Boolean(rule.required)),
);
const isRequiredField = computed<boolean>(() => isRequired.value || Boolean(required));

const shouldShowError = computed<boolean>(
  () =>
    validateStateDebounced.value === 'error' && showMessage && (formContext?.showMessage ?? true),
);

const currentLabel = computed<string>(() => `${label || ''}${formContext?.labelSuffix || ''}`);

const _inlineMessage = computed<boolean>(() => {
  if (typeof inlineMessage === 'boolean') return inlineMessage;
  return formContext?.inlineMessage ?? false;
});

const asteriskClass = computed<string>(() => {
  if (!isRequiredField.value || formContext?.hideRequiredAsterisk) return '';
  return formContext?.requireAsteriskPosition === 'right'
    ? "after:ml-1 after:text-error after:content-['*']"
    : "before:mr-1 before:text-error before:content-['*']";
});

const rootLayoutClasses = computed<string[]>(() => {
  const isTop = resolvedLabelPosition.value === 'top';
  if (formContext?.inline) {
    return [isTop ? 'block' : 'inline-flex', 'mr-8 align-middle last:mr-0'];
  }
  return [isTop ? 'block' : 'flex'];
});

const formItemClasses = computed(() => [
  'av-form-item group/form-item min-w-0',
  `av-form-item--${sizeKey.value}`,
  `av-form-item--label-${resolvedLabelPosition.value}`,
  formContext?.requireAsteriskPosition === 'right' ? 'asterisk-right' : 'asterisk-left',
  rootLayoutClasses.value,
  isNested ? 'mb-0' : ROOT_MARGIN_CLASSES[sizeKey.value],
  {
    'is-error': validateState.value === 'error',
    'is-validating': validateState.value === 'validating',
    'is-success': validateState.value === 'success',
    'is-required': isRequiredField.value,
    'is-no-asterisk': Boolean(formContext?.hideRequiredAsterisk),
    'av-form-item--feedback': Boolean(formContext?.statusIcon),
  },
]);

const labelClasses = computed(() => {
  const base = [
    'av-form-item__label av-form-item-label shrink-0 items-start box-border font-normal text-default',
  ];
  if (resolvedLabelPosition.value === 'top') {
    return [
      ...base,
      'block w-fit pr-0 text-left',
      TOP_LABEL_CLASSES[sizeKey.value],
      asteriskClass.value,
    ];
  }
  return [
    ...base,
    'inline-flex pr-3',
    HORIZONTAL_LABEL_CLASSES[sizeKey.value],
    resolvedLabelPosition.value === 'left' ? 'justify-start text-left' : 'justify-end text-right',
    asteriskClass.value,
  ];
});

const contentClasses = computed(() => [
  'av-form-item__content relative flex min-w-0 flex-1 flex-wrap items-center',
  CONTENT_SIZE_CLASSES[sizeKey.value],
]);

const validateClasses = computed(() => [
  'av-form-item__error text-xs leading-none text-error',
  _inlineMessage.value ? 'relative ml-2.5 inline-block' : 'absolute top-full left-0',
  ERROR_PADDING_CLASSES[sizeKey.value],
]);

const errorId = `${labelId}-error`;

const setValidationState = (state: FormItemValidateState): void => {
  validateState.value = state;
};

const emitValidate = (isValid: boolean, message: string): void => {
  if (prop) {
    formContext?.emit('validate', prop, isValid, message);
  }
};

const onValidationFailed = (failure: FormValidateFailure): void => {
  const { errors } = failure;
  if (!errors || !failure.fields) {
    console.error(failure);
  }

  setValidationState('error');
  validateMessage.value = errors ? (errors[0]?.message ?? `${prop ?? ''} is required`) : '';
  emitValidate(false, validateMessage.value);
};

const onValidationSucceeded = (): void => {
  setValidationState('success');
  emitValidate(true, '');
};

const toFormValidateFailure = (value: unknown): FormValidateFailure => {
  if (!isRecord(value)) return { errors: null, fields: {} };

  const rawErrors = value.errors;
  const errors = isValidateErrorList(rawErrors) ? rawErrors : null;
  const fields = isValidateFieldsError(value.fields) ? value.fields : {};
  return { errors, fields };
};

const doValidate = (targetRules: RuleItem[]): Promise<true> => {
  const modelName = propString.value;
  const validator = new AsyncValidator({ [modelName]: targetRules });
  return validator
    .validate({ [modelName]: fieldValue.value }, { firstFields: true })
    .then(() => {
      onValidationSucceeded();
      return true as const;
    })
    .catch((validationError: unknown) => {
      const failure = toFormValidateFailure(validationError);
      onValidationFailed(failure);
      return Promise.reject(failure);
    });
};

const validate: FormItemContext['validate'] = async (trigger, callback) => {
  if (isResettingField || !prop) {
    return false;
  }

  const hasCallback = typeof callback === 'function';
  if (!validateEnabled.value) {
    callback?.(false);
    return false;
  }

  const targetRules = getFilteredRule(trigger);
  if (targetRules.length === 0) {
    callback?.(true);
    return true;
  }

  setValidationState('validating');

  return doValidate(targetRules)
    .then(() => {
      callback?.(true);
      return true as const;
    })
    .catch((failure: FormValidateFailure) => {
      callback?.(false, failure.fields);
      return hasCallback ? false : Promise.reject(failure.fields);
    });
};

const clearValidate: FormItemContext['clearValidate'] = (): void => {
  setValidationState('');
  validateMessage.value = '';
  isResettingField = false;
};

const resetField: FormItemContext['resetField'] = (): void => {
  const currentModel = formContext?.model;
  if (!currentModel || !prop) return;

  const computedValue = getProp(currentModel, prop);
  isResettingField = true;
  computedValue.value = cloneDeep(initialValue);
  void nextTick().then(() => {
    clearValidate();
    isResettingField = false;
  });
};

const addInputId: FormItemContext['addInputId'] = (id) => {
  if (!inputIds.value.includes(id)) {
    inputIds.value.push(id);
  }
};

const removeInputId: FormItemContext['removeInputId'] = (id) => {
  inputIds.value = inputIds.value.filter((inputId) => inputId !== id);
};

const setInitialValue: FormItemContext['setInitialValue'] = (value) => {
  initialValue = cloneDeep(value);
};

const getInitialValue: FormItemContext['getInitialValue'] = () => initialValue;

watch(
  () => error,
  (value) => {
    validateMessage.value = value || '';
    setValidationState(value ? 'error' : '');
  },
  { immediate: true },
);

watch(
  () => validateStatus,
  (value) => setValidationState(value || ''),
);

const context = reactive({
  get label() {
    return label;
  },
  get labelWidth() {
    return labelWidth;
  },
  get labelPosition() {
    return labelPosition;
  },
  get prop() {
    return prop;
  },
  get required() {
    return required;
  },
  get rules() {
    return rules;
  },
  get error() {
    return error;
  },
  get validateStatus() {
    return validateStatus;
  },
  get for() {
    return forProp;
  },
  get inlineMessage() {
    return inlineMessage;
  },
  get showMessage() {
    return showMessage;
  },
  get size() {
    return _size.value;
  },
  $el: formItemRef,
  validateMessage,
  validateMessageId: errorId,
  validateState,
  labelId,
  inputIds,
  isGroup,
  hasLabel,
  fieldValue,
  propString,
  addInputId,
  removeInputId,
  resetField,
  clearValidate,
  validate,
  setInitialValue,
  getInitialValue,
});

provide(formItemContextKey, context);

watch(propString, (newPropString, oldPropString) => {
  if (!formContext || !oldPropString) return;
  formContext.removeField(context, oldPropString);
  if (newPropString) {
    setInitialValue(fieldValue.value);
    formContext.addField(context);
  }
});

onMounted(() => {
  if (prop) {
    setInitialValue(fieldValue.value);
    formContext?.addField(context);
  }
});

onBeforeUnmount(() => {
  formContext?.removeField(context);
});

defineExpose({
  size: _size,
  validateMessage,
  validateState,
  validate,
  clearValidate,
  resetField,
  setInitialValue,
});
</script>

<template>
  <div
    ref="formItemRef"
    :class="formItemClasses"
    :role="isGroup ? 'group' : undefined"
    :aria-labelledby="isGroup ? labelId : undefined"
    :data-validate-state="validateState || undefined"
  >
    <AvLabelWrap
      :is-auto-width="labelStyle.width === 'auto'"
      :update-all="formContext?.labelWidth === 'auto'"
    >
      <component
        :is="labelFor ? 'label' : 'div'"
        v-if="hasLabel"
        :id="labelId"
        :for="labelFor || undefined"
        :class="labelClasses"
        :style="labelStyle"
      >
        <slot name="label" :label="currentLabel">{{ currentLabel }}</slot>
      </component>
    </AvLabelWrap>

    <div :class="contentClasses" :style="contentStyle">
      <slot />
      <slot v-if="shouldShowError" name="error" :error="validateMessage">
        <div :id="errorId" :class="validateClasses" role="alert">
          {{ validateMessage }}
        </div>
      </slot>
    </div>
  </div>
</template>
