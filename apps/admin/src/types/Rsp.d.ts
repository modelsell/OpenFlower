declare namespace WishRsp {
  interface BaseList<T> {
    rows: T[];
    count: number;
    page: number;
  }
}
