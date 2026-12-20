<script setup lang="ts">
import { computed, provide, reactive, ref, watch } from 'vue';
import type { ValidateFieldsError } from 'async-validator';
import { formContextKey } from '../constants';
import { useFormSize } from '../hooks';
import type {
  Arrayable,
  FormContext,
  FormItemContext,
  FormItemProp,
  FormProps,
  FormValidateCallback,
  FormValidationResult,
} from '../types';
import {
  NOOP,
  cloneDeep,
  debugWarn,
  ensureArray,
  filterFields,
  getProp,
  isValidateFieldsError,
  useFormLabelWidth,
} from '../utils';

defineOptions({ name: 'AvForm' });

const {
  size,
  disabled,
  model,
  rules,
  labelPosition = 'right',
  requireAsteriskPosition = 'left',
  labelWidth = '',
  labelSuffix = '',
  inline = false,
  inlineMessage = false,
  statusIcon = false,
  showMessage = true,
  validateOnRuleChange = true,
  hideRequiredAsterisk = false,
  scrollToError = false,
  scrollIntoViewOptions = true,
} = defineProps<FormProps>();

const emit = defineEmits<{
  (event: 'validate', prop: FormItemProp, isValid: boolean, message: string): void;
}>();

const formRef = ref<HTMLFormElement>();
const fields = reactive<FormItemContext[]>([]);
const initialValues = new Map<string, unknown>();
const formSize = useFormSize();

const formClasses = computed(() => [
  'av-form w-full',
  `av-form--${formSize.value || 'default'}`,
  labelPosition ? `av-form--label-${labelPosition}` : '',
  inline && labelPosition === 'top' ? 'flex flex-wrap' : '',
  {
    'av-form--inline': inline,
  },
]);

const getField: FormContext['getField'] = (prop) => filterFields(fields, [prop])[0];

const addField: FormContext['addField'] = (field) => {
  if (!fields.includes(field)) {
    fields.push(field);
  }
  if (field.propString) {
    if (initialValues.has(field.propString)) {
      field.setInitialValue(initialValues.get(field.propString));
    } else {
      initialValues.set(field.propString, cloneDeep(field.fieldValue));
    }
  }
};

const removeField: FormContext['removeField'] = (field, oldPropString) => {
  if (oldPropString) {
    initialValues.delete(oldPropString);
    return;
  }

  const index = fields.indexOf(field);
  if (index > -1) {
    fields.splice(index, 1);
    if (field.propString) {
      initialValues.set(field.propString, cloneDeep(field.getInitialValue()));
    }
  }
};

const setInitialValues: FormContext['setInitialValues'] = (initModel) => {
  if (!model) {
    debugWarn('AvForm', 'model is required for setInitialValues to work.');
    return;
  }
  if (!initModel) {
    debugWarn('AvForm', 'initModel is required for setInitialValues to work.');
    return;
  }

  for (const key of initialValues.keys()) {
    initialValues.set(key, cloneDeep(getProp(initModel, key).value));
  }
  fields.forEach((field) => {
    if (field.prop) {
      field.setInitialValue(getProp(initModel, field.prop).value);
    }
  });
};

const resetFields: FormContext['resetFields'] = (properties = []) => {
  if (!model) {
    debugWarn('AvForm', 'model is required for resetFields to work.');
    return;
  }

  const formModel = model;
  filterFields(fields, properties).forEach((field) => field.resetField());

  const activePropStrings = new Set(
    fields.map((field) => field.propString).filter((propString) => propString.length > 0),
  );
  const propsToCheck =
    properties.length > 0
      ? ensureArray(properties).map((prop) => (Array.isArray(prop) ? prop.join('.') : prop))
      : [...initialValues.keys()];

  for (const propString of propsToCheck) {
    if (!activePropStrings.has(propString) && initialValues.has(propString)) {
      getProp(formModel, propString).value = cloneDeep(initialValues.get(propString));
    }
  }
};

const clearValidate: FormContext['clearValidate'] = (properties = []) => {
  filterFields(fields, properties).forEach((field) => field.clearValidate());
};

const isValidatable = computed<boolean>(() => {
  const hasModel = Boolean(model);
  if (!hasModel) {
    debugWarn('AvForm', 'model is required for validate to work.');
  }
  return hasModel;
});

const obtainValidateFields = (properties: Arrayable<FormItemProp>): FormItemContext[] => {
  if (fields.length === 0) return [];

  const filteredFields = filterFields(fields, properties);
  if (filteredFields.length === 0) {
    debugWarn('AvForm', 'please pass correct props!');
    return [];
  }
  return filteredFields;
};

const doValidateField = async (properties: Arrayable<FormItemProp> = []): Promise<boolean> => {
  if (!isValidatable.value) return false;

  const targetFields = obtainValidateFields(properties);
  if (targetFields.length === 0) return true;

  let validationErrors: ValidateFieldsError = {};
  for (const field of targetFields) {
    try {
      await field.validate('');
      if (field.validateState === 'error' && !field.error) {
        field.resetField();
      }
    } catch (error: unknown) {
      if (isValidateFieldsError(error)) {
        validationErrors = { ...validationErrors, ...error };
      } else {
        throw error;
      }
    }
  }

  if (Object.keys(validationErrors).length === 0) return true;
  return Promise.reject(validationErrors);
};

const validateField: FormContext['validateField'] = async (modelProps = [], callback) => {
  let result = false;
  const shouldThrow = typeof callback !== 'function';
  try {
    result = await doValidateField(modelProps);
    if (result === true) {
      await callback?.(result);
    }
    return result;
  } catch (error: unknown) {
    if (error instanceof Error) throw error;

    const invalidFields = isValidateFieldsError(error) ? error : {};
    if (scrollToError && formRef.value) {
      const formItem = formRef.value.querySelector<HTMLElement>('.av-form-item.is-error');
      formItem?.scrollIntoView(scrollIntoViewOptions);
    }
    if (!result) {
      await callback?.(false, invalidFields);
    }
    return shouldThrow ? Promise.reject(invalidFields) : result;
  }
};

const validate = (callback?: FormValidateCallback): FormValidationResult =>
  validateField(undefined, callback);

const scrollToField = (prop: FormItemProp): void => {
  const field = getField(prop);
  field?.$el?.scrollIntoView(scrollIntoViewOptions);
};

watch(
  () => rules,
  () => {
    if (validateOnRuleChange) {
      void validate().catch(NOOP);
    }
  },
  { deep: true, flush: 'post' },
);

const labelWidthState = useFormLabelWidth();

const formContext = reactive<FormContext>({
  get size() {
    return size;
  },
  get disabled() {
    return disabled;
  },
  get model() {
    return model;
  },
  get rules() {
    return rules;
  },
  get labelPosition() {
    return labelPosition;
  },
  get requireAsteriskPosition() {
    return requireAsteriskPosition;
  },
  get labelWidth() {
    return labelWidth;
  },
  get labelSuffix() {
    return labelSuffix;
  },
  get inline() {
    return inline;
  },
  get inlineMessage() {
    return inlineMessage;
  },
  get statusIcon() {
    return statusIcon;
  },
  get showMessage() {
    return showMessage;
  },
  get validateOnRuleChange() {
    return validateOnRuleChange;
  },
  get hideRequiredAsterisk() {
    return hideRequiredAsterisk;
  },
  get scrollToError() {
    return scrollToError;
  },
  get scrollIntoViewOptions() {
    return scrollIntoViewOptions;
  },
  get autoLabelWidth() {
    return labelWidthState.autoLabelWidth.value;
  },
  registerLabelWidth: labelWidthState.registerLabelWidth,
  deregisterLabelWidth: labelWidthState.deregisterLabelWidth,
  emit,
  getField,
  addField,
  removeField,
  resetFields,
  setInitialValues,
  clearValidate,
  validateField,
});

provide(formContextKey, formContext);

defineExpose({
  validate,
  validateField,
  resetFields,
  clearValidate,
  scrollToField,
  getField,
  fields,
  setInitialValues,
});
</script>

<template>
  <form ref="formRef" :class="formClasses">
    <slot />
  </form>
</template>
