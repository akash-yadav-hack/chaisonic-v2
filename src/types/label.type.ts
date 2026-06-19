export type Label = {
  id: string;
  userId: string;
  name: string;
  slug: string;
  color: string;
  createdAt: Date;
};

export type CreateLabelPayload = {
  name: string;
  color: string;
};
