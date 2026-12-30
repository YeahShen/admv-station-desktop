export type PageVo<T> = {
  records: T[];
  pageNumber: number;
  pageSize: number;
  totalPage: number;
  totalRow: number;
};

export type PageQuery = {
  pageNumber: number;
  pageSize: number;
};
