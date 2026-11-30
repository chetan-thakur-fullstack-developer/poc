/**
 * @file offlineQueue.js
 * @description IndexedDB & LocalStorage fallback offline mutation queue for network resiliency.
 */

const OFFLINE_QUEUE_KEY = 'ew_offline_mutation_queue';

/**
 * Retrieves the current offline mutation queue from localStorage/IndexedDB fallback.
 * @returns {Array<Object>} Array of pending mutation objects.
 */
export const getOfflineQueue = () => {
  try {
    const raw = localStorage.getItem(OFFLINE_QUEUE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

/**
 * Persists the offline mutation queue.
 * @param {Array<Object>} queue - The queue array to persist.
 */
const saveOfflineQueue = (queue) => {
  try {
    localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(queue));
  } catch (err) {
    console.error('Failed to save offline mutation queue', err);
  }
};

/**
 * Enqueues a Supabase mutation when offline.
 * @param {Object} mutation - Mutation descriptor { table, operation, payload, timestamp }.
 * @returns {Array<Object>} Updated queue.
 */
export const enqueueMutation = (mutation) => {
  const queue = getOfflineQueue();
  const entry = {
    id: 'mut_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9),
    timestamp: Date.now(),
    ...mutation
  };
  queue.push(entry);
  saveOfflineQueue(queue);
  return queue;
};

/**
 * Clears the offline mutation queue upon successful sync.
 */
export const clearOfflineQueue = () => {
  try {
    localStorage.removeItem(OFFLINE_QUEUE_KEY);
  } catch {}
};

/**
 * Attempts to flush and process pending offline mutations against Supabase.
 * @param {Object} supabaseClient - Supabase client instance.
 * @returns {Promise<{successCount: number, errorCount: number}>} Sync result summary.
 */
export const syncOfflineQueue = async (supabaseClient) => {
  if (!navigator.onLine || !supabaseClient) {
    return { successCount: 0, errorCount: 0 };
  }

  const queue = getOfflineQueue();
  if (queue.length === 0) {
    return { successCount: 0, errorCount: 0 };
  }

  let successCount = 0;
  let errorCount = 0;
  const remainingQueue = [];

  for (const mut of queue) {
    try {
      const { table, operation, payload } = mut;
      let res = null;

      if (operation === 'upsert' || operation === 'insert') {
        res = await supabaseClient.from(table).upsert(payload);
      } else if (operation === 'delete') {
        const query = supabaseClient.from(table).delete();
        if (payload?.id) {
          query.eq('id', payload.id);
        }
        if (payload?.user_id) {
          query.eq('user_id', payload.user_id);
        }
        res = await query;
      }

      if (res && res.error) {
        errorCount++;
        remainingQueue.push(mut); // Keep in queue for retry
      } else {
        successCount++;
      }
    } catch (err) {
      errorCount++;
      remainingQueue.push(mut);
    }
  }

  saveOfflineQueue(remainingQueue);
  return { successCount, errorCount };
};
