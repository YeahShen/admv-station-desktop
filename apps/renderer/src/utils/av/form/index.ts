import AvForm from './components/AvForm.vue';
import AvFormItem from './components/AvFormItem.vue';

export { AvForm, AvFormItem };
export * from './constants';
export * from './hooks';
export * from './types';

export type FormInstance = InstanceType<typeof AvForm>;
export type FormItemInstance = InstanceType<typeof AvFormItem>;
