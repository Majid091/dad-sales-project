import { configureStore } from '@reduxjs/toolkit';
import userReducer from '@/store/user/userSlice';
import activityReducer from "@/store/activity/activitySlice";
import { TypedUseSelectorHook, useDispatch, useSelector } from 'react-redux';
export const store = configureStore({
  reducer: {
    user: userReducer,
    activity: activityReducer
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
export const useAppDispatch: () => AppDispatch = useDispatch;
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector;