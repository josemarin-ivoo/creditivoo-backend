export interface PaginationResponse<T> {
  data: T[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  metadata?: any;
}

export class PaginationResponseMapper {
  static map<T>(
    data: T[],
    page: number,
    pageSize: number,
    total: number,
    totalPages: number = Math.ceil(total / pageSize),
    metadata?: any
  ): PaginationResponse<T> {
    return {
      data,
      page,
      pageSize,
      totalPages,
      total,
      metadata,
    };
  }
}
