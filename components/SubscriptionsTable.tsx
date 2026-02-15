// components/SubscriptionsTable.tsx
'use client';

import React, { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import type { AppDispatch, RootState } from '../store';
import {
  fetchSubscriptions,
  addSubscription,
  cancelSubscription,
  optimisticCancel,
  Subscription
} from '../store/subscriptionsSlice';

/**
 * SubscriptionsTable
 *
 * - Shows active count and list of subscriptions
 * - "Add subscription" button calls POST /api/subscriptions
 * - Per-item "Cancel" button does an optimistic local cancellation for the chosen id
 *   (so the user sees an immediate result), then we call the server PATCH and re-sync.
 *
 * Notes:
 * - The backend PATCH cancels a single active subscription but doesn't accept an id.
 *   Because the API is fixed for this exercise we:
 *   1) Optimistically mark the chosen subscription as cancelled locally.
 *   2) Call PATCH (which will cancel some active server-side subscription).
 *   3) Re-fetch the authoritative list so UI and server are consistent.
 */

export const SubscriptionsTable: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const { data, activeCount, loading, adding, cancelling, error } = useSelector(
    (state: RootState) => state.subscriptions
  );

  useEffect(() => {
    dispatch(fetchSubscriptions());
  }, [dispatch]);

  const handleAdd = async () => {
    // Adds an active subscription on the server, then re-syncs via thunk
    dispatch(addSubscription());
  };

  const handleCancel = (sub: Subscription) => {
    // Optimistically update the specific item chosen by the user to give immediate feedback.
    // This improves UX while we call the server's PATCH (which is not id-specific).
    if (sub.status !== 'active') return;
    dispatch(optimisticCancel(sub.id));
    // call server PATCH; the thunk will re-fetch authoritative list afterward.
    dispatch(cancelSubscription({ id: sub.id }));
  };

  if (loading) return <p>Loading subscriptions…</p>;

  return (
    <>
      <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 12 }}>
        <h3 style={{ margin: 0 }}>Subscriptions</h3>
        <div style={{ marginLeft: 'auto' }}>
          <strong>Active: {activeCount}</strong>
        </div>
      </div>

      <div style={{ marginBottom: 12 }}>
        <button onClick={handleAdd} disabled={adding} aria-busy={adding}>
          {adding ? 'Adding…' : 'Add subscription'}
        </button>
        <span style={{ marginLeft: 12, color: '#666' }}>
          {cancelling ? 'Performing cancel…' : ''}
        </span>
      </div>

      {error && (
        <div role="alert" style={{ color: 'crimson', marginBottom: 12 }}>
          {error}
        </div>
      )}

      <ul>
        {data.length === 0 && <li>No subscriptions yet</li>}
        {data.map((s) => (
          <li key={s.id} style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
            <div style={{ minWidth: 220 }}>
              <strong>ID:</strong> {s.id} &nbsp; <em>({s.status})</em>
            </div>
            <div>
              {s.status === 'active' ? (
                <button
                  onClick={() => handleCancel(s)}
                  disabled={cancelling}
                  aria-disabled={cancelling}
                >
                  Cancel
                </button>
              ) : (
                <span style={{ color: '#666' }}>Cancelled</span>
              )}
            </div>
          </li>
        ))}
      </ul>

      <hr />

      <details style={{ marginTop: 12 }}>
        <summary>Notes about API & behavior</summary>
        <p style={{ marginTop: 8 }}>
          The server-side API stores data in-memory. <strong>PATCH /api/subscriptions</strong> cancels
          one active subscription but does not accept an ID. To let users cancel a specific item,
          the UI performs an optimistic local cancellation and then calls the server PATCH followed
          by a re-sync (GET) so the final state is authoritative.
        </p>
      </details>
    </>
  );
};