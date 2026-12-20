import type { InjectionKey } from 'vue';
import type { FormContext, FormItemContext } from './types';

export const componentSizes = ['', 'default', 'small', 'large'] as const;
export type ComponentSize = (typeof componentSizes)[number];

export const formItemValidateStates = ['', 'error', 'validating', 'success'] as const;
export type FormItemValidateState = (typeof formItemValidateStates)[number];

export const formContextKey: InjectionKey<FormContext> = Symbol('av-form-context');
export const formItemContextKey: InjectionKey<FormItemContext | undefined> =
  Symbol('av-form-item-context');
