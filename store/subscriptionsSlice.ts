// store/subscriptionsSlice.ts
import { createSlice, createAsyncThunk, PayloadAction } from "@reduxjs/toolkit";
import type { RootState } from "./index";

/**
 * Async thunks:
 * - fetchSubscriptions: GET /api/subscriptions
 * - addSubscription: POST /api/subscriptions (then re-fetch)
 * - cancelSubscription: PATCH /api/subscriptions (then re-fetch)
 *
 * Note: The API's PATCH cancels one active subscription but does not accept an ID.
 * To let users cancel a specific subscription in the UI, we provide an optimistic
 * reducer (`optimisticCancel`) which immediately marks the selected subscription as
 * cancelled locally, then we call the server-side PATCH and re-sync the list.
 */

/* -------- Types -------- */
export type Subscription = {
  id: string;
  status: "active" | "cancelled";
};

type SubscriptionsState = {
  data: Subscription[];
  loading: boolean; // used for the main data fetch
  adding: boolean; // UI state while adding
  cancelling: boolean; // UI state while performing a cancel request
  activeCount: number;
  error?: string | null;
};

const initialState: SubscriptionsState = {
  data: [],
  loading: false,
  adding: false,
  cancelling: false,
  activeCount: 0,
  error: null
};

/* -------- Thunks -------- */
export const fetchSubscriptions = createAsyncThunk<
  Subscription[],
  void,
  { state: RootState }
>("subscriptions/fetch", async () => {
  const res = await fetch("/api/subscriptions");
  if (!res.ok) throw new Error("Failed to fetch subscriptions");
  return res.json();
});

export const addSubscription = createAsyncThunk<
  Subscription,
  void,
  { state: RootState; rejectValue: string }
>("subscriptions/add", async (_, thunkAPI) => {
  try {
    const res = await fetch("/api/subscriptions", { method: "POST" });
    if (!res.ok) throw new Error("Failed to add subscription");
    const data = await res.json();
    // re-sync list so derived values (counts) are authoritative from server
    await thunkAPI.dispatch(fetchSubscriptions());
    return data;
  } catch (err: any) {
    return thunkAPI.rejectWithValue(err.message ?? "Add failed");
  }
});

export const cancelSubscription = createAsyncThunk<
  Subscription | null,
  { id?: string } | void,
  { state: RootState; rejectValue: string }
>("subscriptions/cancel", async (_arg, thunkAPI) => {
  try {
    // API is fixed: PATCH /api/subscriptions cancels one active subscription (no id param)
    const res = await fetch("/api/subscriptions", { method: "PATCH" });
    if (!res.ok) throw new Error("Failed to cancel subscription");
    const data = await res.json();
    // re-sync authoritative list
    await thunkAPI.dispatch(fetchSubscriptions());
    return data;
  } catch (err: any) {
    return thunkAPI.rejectWithValue(err.message ?? "Cancel failed");
  }
});

/* -------- Slice -------- */
const subscriptionsSlice = createSlice({
  name: "subscriptions",
  initialState,
  reducers: {
    /**
     * Optimistic UI update to mark a specific subscription as cancelled immediately.
     * This compensates for the API's lack of "cancel by id" capability while keeping
     * the server authoritative by re-fetching after the PATCH.
     */
    optimisticCancel(state, action: PayloadAction<string>) {
      const id = action.payload;
      state.data = state.data.map((s) =>
        s.id === id ? { ...s, status: "cancelled" } : s
      );
      state.activeCount = state.data.filter((s) => s.status === "active").length;
    },
    // We could add optimisticAdd if desired; we choose to re-fetch after POST instead.
  },
  extraReducers: (builder) => {
    // fetchSubscriptions
    builder.addCase(fetchSubscriptions.pending, (state) => {
      state.loading = true;
      state.error = null;
    });
    builder.addCase(fetchSubscriptions.fulfilled, (state, action) => {
      state.data = action.payload;
      state.activeCount = action.payload.filter((s) => s.status === "active")
        .length;
      state.loading = false;
    });
    builder.addCase(fetchSubscriptions.rejected, (state, action) => {
      state.loading = false;
      state.error = action.error.message ?? "Failed to fetch subscriptions";
    });

    // addSubscription
    builder.addCase(addSubscription.pending, (state) => {
      state.adding = true;
      state.error = null;
    });
    builder.addCase(addSubscription.fulfilled, (state /*, action */) => {
      // we re-fetched inside the thunk, so authoritative list will already be available
      state.adding = false;
    });
    builder.addCase(addSubscription.rejected, (state, action) => {
      state.adding = false;
      state.error = action.payload ?? action.error.message ?? "Add failed";
    });

    // cancelSubscription
    builder.addCase(cancelSubscription.pending, (state) => {
      state.cancelling = true;
      state.error = null;
    });
    builder.addCase(cancelSubscription.fulfilled, (state) => {
      // re-fetch performed inside thunk -> state will be updated by fetchSubscriptions
      state.cancelling = false;
    });
    builder.addCase(cancelSubscription.rejected, (state, action) => {
      state.cancelling = false;
      state.error = action.payload ?? action.error.message ?? "Cancel failed";
    });
  }
});

export const { optimisticCancel } = subscriptionsSlice.actions;
export default subscriptionsSlice.reducer;