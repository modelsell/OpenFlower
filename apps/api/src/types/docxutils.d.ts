declare namespace DocxUtils {
  namespace CreateTjesisDocx {
    interface Params {
      title: string | number;
      chapters: {
        title: string;
        content?: string | string[];
        children?: {
          title: string;
          content: string | string[];
        }[];
      }[];
    }
  }
}
