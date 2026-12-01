import type { NextFunction, Request, Response } from 'express';
import { getStore } from '../services/storage/index.js';
import type { UserProfile } from '../services/storage/types.js';

export interface AuthenticatedRequest extends Request {
  user?: UserProfile;
  accessToken?: string;
}

const WORKSPACE_ID_PATTERN = /^[a-zA-Z0-9_-]{8,64}$/;

export function extractWorkspaceId(req: Request): string {
  const raw = req.header('x-workspace-id')?.trim() || '';
  if (WORKSPACE_ID_PATTERN.test(raw)) {
    return raw;
  }
  return 'default-workspace';
}

async function resolveWorkspaceUser(req: Request): Promise<UserProfile> {
  const workspaceId = extractWorkspaceId(req);
  const userId = `guest_${workspaceId}`;
  const email = `${userId}@workspace.sikshavoice.local`;
  const store = await getStore();
  return store.ensureWorkspaceUser({
    id: userId,
    email,
    name: 'Learner',
  });
}

export async function requireAuth(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    req.user = await resolveWorkspaceUser(req);
    next();
  } catch (error) {
    next(error);
  }
}

export async function optionalAuth(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    req.user = await resolveWorkspaceUser(req);
    next();
  } catch {
    next();
  }
}
