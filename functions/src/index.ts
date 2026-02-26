import * as admin from 'firebase-admin';

// Initialize Firebase Admin
admin.initializeApp();

// Export all functions
export { checkMutualLike } from './matches';
export { processScheduledLikes } from './scheduledLikes';
export { cleanupExpiredData } from './cleanup';
export { onUserDeleted } from './users';
