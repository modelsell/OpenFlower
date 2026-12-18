export {};

declare global {
  namespace Express {
    // 扩展 User 接口，而不是 Request 接口
    // 这样 passport 注入的 req.user (类型为 User) 就会自动拥有这些属性
    interface User {
      username: string;
      client: string;
      id: number; // 这里的 id 应该是必须的，根据业务逻辑
      email: string;
      role: string;
      iat?: number;
      exp?: number;
      phone?: string;
    }

    interface Request {
      // user 属性通常由 passport 类型定义处理，但如果我们不扩展 User 而直接覆盖 Request 也可以
      // 但最好的做法是扩展 User。
      // 不过为了兼容性，保留 abortController
      abortController?: AbortController;

      // 在某些情况下，如果 passport 类型未加载，可能需要显式声明，但通常扩展 User 就够了。
      // 为了保险起见，我们这里不重新定义 user，以免与 passport 冲突。
    }
  }
}
