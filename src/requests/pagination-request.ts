export class PaginationRequest {
    page: number;
    pageSize: number;
  
    constructor(page: number = 1, pageSize: number = 10) {
      if (page < 1) throw new Error("Page must be greater than 0");
      if (pageSize < 1) throw new Error("PageSize must be greater than 0");
  
      this.page = page;
      this.pageSize = pageSize;
    }
  
    get skip(): number {
      return (this.page - 1) * this.pageSize;
    }
  
    get take(): number {
      return this.pageSize;
    }
  }
  