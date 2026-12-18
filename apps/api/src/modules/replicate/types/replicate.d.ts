declare namespace Replicate {
  // replicate_timeout 超时时间
  // replicate_url     链接
  // replicate_notice 公告
  // replicate_token Token
  // replicate_ecommerce_state 虚拟试衣状态 '0' '1'
  // replicate_ecommerce_price 虚拟试衣价格
  // replicate_realisticoutpainter_state  图像扩展   '0' '1'
  // replicate_realisticoutpainter_price 图像扩展价格
  // replicate_realistic_state  背景替换   '0' '1'
  // replicate_realistic_price 背景替换价格

  // type ecommerce 虚拟试衣 realisticoutpainter 图像扩展 realistic 背景替换
  type Type = 'ecommerce' | 'realisticoutpainter' | 'realistic';
  type Status = 'starting' | 'succeeded' | 'failed';

  interface Info {
    id: number;
    image_url: string;
    failed_reason: string;
    userId: number;
    type: Type;
    status: Status;
    jobId: string;
  }

  interface Job {
    getUrl: string;
    dbInfo: Info;
    timeout: number;
  }

  interface TaskFindInfo {
    id: string;
    model: string;
    version: string;
    input: Input;
    logs: string;
    output: Output;
    data_removed: boolean;
    error: null;
    status: Status;
    created_at: string;
    started_at: string;
    completed_at: string;
    urls: Urls;
    metrics: Metrics;
  }

  interface Metrics {
    predict_time: number;
  }

  interface Urls {
    cancel: string;
    get: string;
  }

  interface Output {
    images?: string[];
    image?: string;
    payload: Payload;
  }

  interface Payload {
    info: string;
  }

  interface Input {
    commerce_image: string;
    face_image: string;
    steps: number;
  }

  interface Params<T> {
    version: // 试衣
    | '39860afc9f164ce9734d5666d17a771f986dd2bd3ad0935d845054f73bbec447'
      // 扩图
      | 'e68b0ec017719fc2c7455d2333183e1016312353c250981a23d04a20970b6824'
      // 背景替换
      | '1fbd2b79f5cc40346dece1f1bba461c4239e012497b479ade7a493979b493ca4';
    input: T;
  }
  /**
   * @description:试衣
   */
  namespace Ecommerce {
    interface Params {
      version: // 试衣
      | '39860afc9f164ce9734d5666d17a771f986dd2bd3ad0935d845054f73bbec447'
        // 扩图
        | 'e68b0ec017719fc2c7455d2333183e1016312353c250981a23d04a20970b6824';
      input: Input;
    }

    interface Input {
      steps: number;
      face_image: string;
      commerce_image: string;
    }

    interface Info {
      id: string;
      model: string;
      version: string;
      input: Input;
      logs: string;
      output: null;
      data_removed: boolean;
      error: null;
      status: string;
      created_at: string;
      urls: Urls;
    }

    interface Urls {
      cancel: string;
      get: string;
    }

    interface Input {
      commerce_image: string;
      face_image: string;
      steps: number;
    }
  }

  /**
   * @description:背景扩图
   */
  namespace Realisticoutpainter {
    type Data = Params<{
      image: string;
      steps: number;
      prompt: string;
      sampler_name: 'DPM++ SDE';
    }>;
  }
}
