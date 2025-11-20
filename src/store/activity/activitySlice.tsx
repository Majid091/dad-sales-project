import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";

export const startLoadingActivity = createAsyncThunk(
    "activity/startLoadingActivity",
    async () => { }
);

export const stopLoadingActivity = createAsyncThunk(
    "activity/stopLoadingActivity",
    async () => { }
);
interface activityTypes {
    loading: boolean;
}

const initialState: activityTypes = {
    loading: false
}

const activitySlice = createSlice({
    name: "activity",
    initialState,
    reducers: {},
    extraReducers: (builder) => {
        builder
            .addCase(startLoadingActivity.pending, (state, action) => {
                state.loading = true;
            })
            .addCase(startLoadingActivity.fulfilled, (state, action) => {
                state.loading = true;
            })
            .addCase(startLoadingActivity.rejected, (state, action) => {
                state.loading = false;
            })

            .addCase(stopLoadingActivity.pending, (state, action) => {
                state.loading = false;
            })
            .addCase(stopLoadingActivity.fulfilled, (state, action) => {
                state.loading = false;
            })
            .addCase(stopLoadingActivity.rejected, (state, action) => {
                state.loading = false;
            });
    },
});

export default activitySlice.reducer;