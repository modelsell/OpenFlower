export type PicWishType = 'segmentation' | 'scale' | 'colorize';

export interface PicWishResponse {
  imageURL: string;
  requestId: string;
}
