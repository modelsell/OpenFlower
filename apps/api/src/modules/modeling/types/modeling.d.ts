declare namespace Modeling {
  type Mode = 'tripo3d';

  type Status = 'queued' | 'running' | 'success' | 'failed' | 'cancelled' | 'unknown' | 'banned' | 'expired';

  /**
   * tripo3d的生成类型
   */
  type Tripo3dType = 'text_to_model' | 'image_to_model' | 'multiview_to_model' | 'refine_model';

  interface AddModelingRepDto {
    code: number;
    data: {
      task_id: string;
    };
  }

  interface ModelingJobData {
    id: number;
    task_id: string;
    type: Tripo3dType;
    mode: Mode;
    timeout: number;
    pbr: boolean;
  }

  interface ModelingTaskInfo {
    code: number;
    data: {
      task_id: string;
      type: Tripo3dType;
      status: Status;
      input:
        | {
            prompt: string;
          }
        | any;
      output: {
        model: string;
        base_model: string;
        pbr_model: string;
        rendered_image: string;
      };
      progress: number;
      create_time: number;
    };
  }
}
