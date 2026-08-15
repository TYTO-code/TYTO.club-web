export type ProjectSellerRequestStatus = 'pending_approval' | 'approved' | 'rejected';

export interface ProjectSellerRequest {
  id: string;
  projectId: string;
  projectTitle: string;
  sellerUid: string;
  sellerName: string;
  message?: string;
  status: ProjectSellerRequestStatus;
  requestedAt?: unknown;
  decidedByUid?: string;
  decidedAt?: unknown;
  rejectionReason?: string;
}
