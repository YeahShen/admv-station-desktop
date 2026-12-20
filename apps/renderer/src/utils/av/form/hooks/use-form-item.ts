import {
  computed,
  getCurrentInstance,
  inject,
  onMounted,
  onUnmounted,
  ref,
  unref,
  useId,
  watch,
} from 'vue';
import type { ComputedRef, MaybeRef, Ref, WatchStopHandle } from 'vue';
import { formContextKey, formItemContextKey } from '../constants';
import type { FormContext, FormItemContext } from '../types';

export interface UseFormItemInputCommonProps {
  id?: string;
  label?: unknown;
  ariaLabel?: unknown;
}

export interface UseFormItemInputIdOptions {
  formItemContext?: FormItemContext;
  disableIdGeneration?: MaybeRef<boolean | undefined>;
  disableIdManagement?: MaybeRef<boolean | undefined>;
}

export const useFormItem = (): {
  form: FormContext | undefined;
  formItem: FormItemContext | undefined;
} => {
  const form = inject(formContextKey, undefined);
  const formItem = inject(formItemContextKey, undefined);
  return { form, formItem };
};

/**
 * Generates and registers an input id for the surrounding form item so its
 * label can target the input. Inputs nested inside a label slot are skipped.
 */
export const useFormItemInputId = (
  props: Partial<UseFormItemInputCommonProps>,
  { formItemContext, disableIdGeneration, disableIdManagement }: UseFormItemInputIdOptions,
): {
  isLabeledByFormItem: ComputedRef<boolean>;
  inputId: Ref<string | undefined>;
} => {
  const instance = getCurrentInstance();
  const generatedId = useId();
  const generationDisabled = computed<boolean>(() => unref(disableIdGeneration) ?? false);
  const managementDisabled = computed<boolean>(() => unref(disableIdManagement) ?? false);
  const inputId = ref<string>();
  let idUnwatch: WatchStopHandle | undefined;

  const inLabel = (): boolean => {
    let parent = instance?.parent ?? null;
    while (parent) {
      const name = parent.type.name;
      if (name === 'AvFormItem') return false;
      if (name === 'AvLabelWrap') return true;
      parent = parent.parent;
    }
    return false;
  };

  const isLabeledByFormItem = computed<boolean>(() => {
    return (
      !(props.label || props.ariaLabel) &&
      Boolean(formItemContext && formItemContext.inputIds.length <= 1)
    );
  });

  onMounted(() => {
    idUnwatch = watch(
      () => [props.id, generationDisabled.value] as const,
      ([idProp, isGenerationDisabled]) => {
        const nextId = idProp ?? (isGenerationDisabled ? undefined : generatedId);
        if (nextId === inputId.value) return;

        if (formItemContext && !inLabel()) {
          if (inputId.value) formItemContext.removeInputId(inputId.value);
          if (!managementDisabled.value && !isGenerationDisabled && nextId) {
            formItemContext.addInputId(nextId);
          }
        }
        inputId.value = nextId;
      },
      { immediate: true },
    );
  });

  onUnmounted(() => {
    idUnwatch?.();
    if (formItemContext && inputId.value) {
      formItemContext.removeInputId(inputId.value);
    }
  });

  return { isLabeledByFormItem, inputId };
};
