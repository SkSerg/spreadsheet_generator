export type OperationLogStatus = "success" | "warning" | "error";
export type OperationLogAction = "validate" | "create" | "rebuild";

export type OperationLogEntry = {
  id: string;
  timestamp: string;
  action: OperationLogAction;
  status: OperationLogStatus;
  summary: string;
  fileName?: string;
  formId?: string;
};
