export type Flatten<T, Prefix extends string = ''> = UnionToIntersection<
  {
    // 数组和函数也是 object，但不能继续下钻：下钻会走进 Array 的方法签名，
    // 而 keyof (() => void) 是 never，最终得到 UnionToIntersection<never> = unknown，
    // 再经联合类型吸收后让整个 Flatten 结果变成 unknown。故把它们当作叶子值。
    [K in keyof T & string]: T[K] extends readonly unknown[] | ((...args: never[]) => unknown)
      ? { [P in `${Prefix}${K}`]: T[K] }
      : T[K] extends object
        ? Flatten<T[K], `${Prefix}${K}.`>
        : { [P in `${Prefix}${K}`]: T[K] };
  }[keyof T & string]
>;

export type UnionToIntersection<U> = (U extends any ? (k: U) => void : never) extends (
  k: infer I,
) => void
  ? I
  : never;

export const isUndefined = (val: any): val is undefined => val === undefined;
export const isBoolean = (val: any): val is boolean => typeof val === 'boolean';
export const isNumber = (val: any): val is number => typeof val === 'number';
