export type TaskType = 'image' | 'video' | 'imageproc' | 'music' | '3d';

export type TaskTableMeta = {
  type: TaskType;
  label: string;
  /* statusKind 标识该表 status 字段的形态，供 service 选查询分支：
     mj-num = midjourney 数字 status；suno-num = suno 数字 status；
     luma-str / replicate-str / modeling-str = 字符串 enum status */
  statusKind: 'mj-num' | 'luma-str' | 'replicate-str' | 'suno-num' | 'modeling-str';
  successStatus: number | string;
  failStatuses: (number | string)[];
  inProgressStatuses: (number | string)[];
  reasonField: string | null;
  modelField: string;
  hasFailureReason: boolean;
};

export const TASK_TABLES: TaskTableMeta[] = [
  {
    type: 'image',
    label: '生图',
    statusKind: 'mj-num',
    successStatus: 3,
    failStatuses: [4, 5],
    inProgressStatuses: [1, 2],
    reasonField: 'failedReason',
    modelField: 'model',
    hasFailureReason: true,
  },
  {
    type: 'video',
    label: '视频',
    statusKind: 'luma-str',
    successStatus: 'completed',
    failStatuses: ['failed'],
    inProgressStatuses: ['pending', 'processing'],
    reasonField: 'failed_reason',
    modelField: 'model',
    hasFailureReason: true,
  },
  {
    type: 'imageproc',
    label: '图片处理',
    statusKind: 'replicate-str',
    successStatus: 'succeeded',
    failStatuses: ['failed'],
    inProgressStatuses: ['starting'],
    reasonField: 'failed_reason',
    modelField: 'type',
    hasFailureReason: true,
  },
  {
    type: 'music',
    label: '音乐',
    statusKind: 'suno-num',
    successStatus: 3,
    failStatuses: [4, 5],
    inProgressStatuses: [0, 1, 2],
    reasonField: null,
    modelField: 'modelName',
    hasFailureReason: false,
  },
  {
    type: '3d',
    label: '3D',
    statusKind: 'modeling-str',
    successStatus: 'success',
    failStatuses: ['failed', 'cancelled', 'banned', 'expired'],
    inProgressStatuses: ['queued', 'running', 'unknown'],
    reasonField: 'failed_reason',
    modelField: 'model',
    hasFailureReason: true,
  },
];

export const ALL_TASK_TYPES: TaskType[] = ['image', 'video', 'imageproc', 'music', '3d'];

export function getTaskTableMeta(type: TaskType): TaskTableMeta {
  const meta = TASK_TABLES.find((t) => t.type === type);
  if (!meta) throw new Error(`unknown task type: ${type}`);
  return meta;
}
