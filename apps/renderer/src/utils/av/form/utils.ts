import { computed, ref, toRaw } from 'vue';
import type { ComputedRef } from 'vue';
import type { ValidateError, ValidateFieldsError } from 'async-validator';
import type { Arrayable, FormItemContext, FormItemProp } from './types';

export const NOOP = (): void => {};

export const debugWarn = (scope: string, message: string): void => {
  if (import.meta.env.DEV) {
    console.warn(new Error(`[${scope}] ${message}`));
  }
};

export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export const isValidateFieldsError = (value: unknown): value is ValidateFieldsError =>
  isRecord(value) && Object.values(value).every((errors) => Array.isArray(errors));

export const isValidateErrorList = (value: unknown): value is ValidateError[] =>
  Array.isArray(value) && value.every((item) => isRecord(item));

const splitPath = (path: string): string[] =>
  path.split(/[.[\]]+/).filter((segment) => segment.length > 0);

const normalizePath = (path: Arrayable<string>): string[] => {
  const segments = Array.isArray(path) ? path : [path];
  return segments.flatMap(splitPath);
};

const UNSAFE_PATH_SEGMENTS = new Set(['__proto__', 'constructor', 'prototype']);

const isObjectLike = (value: unknown): value is Record<PropertyKey, unknown> =>
  value !== null && (typeof value === 'object' || typeof value === 'function');

/**
 * Returns a getter/setter pair for a dot/bracket path on a model object.
 * Adapted from Element Plus `getProp` without depending on lodash.
 */
export const getProp = <T = unknown>(
  obj: object,
  path: Arrayable<string>,
  defaultValue?: T,
): { value: T } => {
  const segments = normalizePath(path);

  return {
    get value(): T {
      if (segments.length === 0) return defaultValue as T;
      let current: unknown = obj;
      for (const segment of segments) {
        if (!isObjectLike(current)) return defaultValue as T;
        current = Reflect.get(current, segment);
      }
      return (current === undefined ? defaultValue : current) as T;
    },
    set value(nextValue: unknown) {
      if (segments.length === 0 || segments.some((segment) => UNSAFE_PATH_SEGMENTS.has(segment))) {
        return;
      }

      let current: unknown = obj;
      segments.forEach((segment, index) => {
        if (!isObjectLike(current)) return;
        if (index === segments.length - 1) {
          Reflect.set(current, segment, nextValue);
          return;
        }

        let next: unknown = Reflect.get(current, segment);
        if (!isObjectLike(next)) {
          const followingSegment = segments[index + 1] ?? '';
          next = /^\d+$/.test(followingSegment) ? [] : {};
          Reflect.set(current, segment, next);
        }
        current = next;
      });
    },
  };
};

export const addUnit = (value?: string | number | null, defaultUnit = 'px'): string => {
  if (value === undefined || value === null) return '';
  if (!value && value !== 0) return '';
  if (typeof value === 'number') return `${value}${defaultUnit}`;
  if (Number.isNaN(Number(value))) return value;
  return `${value}${defaultUnit}`;
};

export const ensureArray = <T>(value: T | T[] | null | undefined): T[] => {
  if (value === null || value === undefined) return [];
  return Array.isArray(value) ? value : [value];
};

const isPlainObject = (value: object): value is Record<string, unknown> => {
  const prototype: unknown = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
};

const cloneValue = (value: unknown, seen: WeakMap<object, unknown>): unknown => {
  if (value === null || typeof value !== 'object') return value;

  const raw = toRaw(value);
  if (raw instanceof Date) return new Date(raw.getTime());
  if (raw instanceof RegExp) return new RegExp(raw.source, raw.flags);

  const cached = seen.get(raw);
  if (cached !== undefined) return cached;

  if (raw instanceof Map) {
    const result = new Map<unknown, unknown>();
    seen.set(raw, result);
    raw.forEach((item, key) => {
      result.set(cloneValue(key, seen), cloneValue(item, seen));
    });
    return result;
  }

  if (raw instanceof Set) {
    const result = new Set<unknown>();
    seen.set(raw, result);
    raw.forEach((item) => {
      result.add(cloneValue(item, seen));
    });
    return result;
  }

  if (Array.isArray(raw)) {
    const result: unknown[] = [];
    seen.set(raw, result);
    raw.forEach((item, index) => {
      result[index] = cloneValue(item, seen);
    });
    return result;
  }

  if (isPlainObject(raw)) {
    const result: Record<string, unknown> = {};
    seen.set(raw, result);
    Object.keys(raw).forEach((key) => {
      result[key] = cloneValue(raw[key], seen);
    });
    return result;
  }

  return raw;
};

export const cloneDeep = <T>(value: T): T => cloneValue(value, new WeakMap()) as T;

export const useFormLabelWidth = (): {
  autoLabelWidth: ComputedRef<string>;
  registerLabelWidth(val: number, oldVal: number): void;
  deregisterLabelWidth(val: number): void;
} => {
  const potentialLabelWidthArr = ref<number[]>([]);

  const autoLabelWidth = computed(() => {
    if (!potentialLabelWidthArr.value.length) return '0';
    const max = Math.max(...potentialLabelWidthArr.value);
    return max ? `${max}px` : '';
  });

  const getLabelWidthIndex = (width: number): number => {
    const index = potentialLabelWidthArr.value.indexOf(width);
    if (index === -1 && autoLabelWidth.value === '0') {
      debugWarn('AvForm', `unexpected width ${width}`);
    }
    return index;
  };

  const registerLabelWidth = (val: number, oldVal: number): void => {
    if (val && oldVal) {
      const index = getLabelWidthIndex(oldVal);
      if (index > -1) {
        potentialLabelWidthArr.value.splice(index, 1, val);
      } else {
        potentialLabelWidthArr.value.push(val);
      }
    } else if (val) {
      potentialLabelWidthArr.value.push(val);
    }
  };

  const deregisterLabelWidth = (val: number): void => {
    const index = getLabelWidthIndex(val);
    if (index > -1) {
      potentialLabelWidthArr.value.splice(index, 1);
    }
  };

  return {
    autoLabelWidth,
    registerLabelWidth,
    deregisterLabelWidth,
  };
};

export const filterFields = (
  fields: FormItemContext[],
  props: Arrayable<FormItemProp>,
): FormItemContext[] => {
  const normalized = ensureArray(props).map((prop) =>
    Array.isArray(prop) ? prop.join('.') : prop,
  );
  return normalized.length > 0
    ? fields.filter((field) => field.propString.length > 0 && normalized.includes(field.propString))
    : fields;
};
