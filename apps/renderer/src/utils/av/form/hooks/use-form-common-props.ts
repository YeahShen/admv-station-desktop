import { computed, getCurrentInstance, inject, unref } from 'vue';
import type { ComputedRef, MaybeRef } from 'vue';
import { componentSizes, formContextKey, formItemContextKey } from '../constants';
import type { ComponentSize } from '../constants';

const componentSizeSet: ReadonlySet<string> = new Set(componentSizes);

const isComponentSize = (value: unknown): value is ComponentSize =>
  typeof value === 'string' && componentSizeSet.has(value);

/**
 * Resolves the effective component size from the nearest source:
 * own prop, explicit fallback, form item, then form.
 */
export const useFormSize = (
  fallback?: MaybeRef<ComponentSize | undefined>,
  ignore: Partial<Record<'prop' | 'form' | 'formItem' | 'global', boolean>> = {},
): ComputedRef<ComponentSize> => {
  const instance = getCurrentInstance();
  const propSize = computed<ComponentSize>(() => {
    if (ignore.prop) return '';
    const rawSize: unknown = instance?.props.size;
    return isComponentSize(rawSize) ? rawSize : '';
  });
  const form = ignore.form ? undefined : inject(formContextKey, undefined);
  const formItem = ignore.formItem ? undefined : inject(formItemContextKey, undefined);

  return computed<ComponentSize>(() => {
    if (propSize.value) return propSize.value;
    const fallbackSize = unref(fallback);
    if (fallbackSize) return fallbackSize;
    if (formItem?.size) return formItem.size;
    if (form?.size) return form.size;
    return '';
  });
};

/**
 * Resolves the disabled state from the nearest source:
 * own prop, explicit fallback, then form.
 */
export const useFormDisabled = (fallback?: MaybeRef<boolean | undefined>): ComputedRef<boolean> => {
  const instance = getCurrentInstance();
  const disabled = computed<boolean | undefined>(() => {
    const rawDisabled: unknown = instance?.props.disabled;
    return typeof rawDisabled === 'boolean' ? rawDisabled : undefined;
  });
  const form = inject(formContextKey, undefined);

  return computed<boolean>(() => disabled.value ?? unref(fallback) ?? form?.disabled ?? false);
};

export const useSize = useFormSize;
export const useDisabled = useFormDisabled;
