import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import http from '@/services/http/httpBaseUrl';
import { startLoadingActivity, stopLoadingActivity } from '../activity/activitySlice';
import { UserType } from '@/types/userTypes';
import { setCookie } from '@/utils/helpers';
import { SignInFormData } from '@/components/auth/SignIn/signIn';
import { SignUpFormData } from '@/components/auth/SignUp/signUp';
import { ForgotPasswordFormData } from '@/components/auth/ForgotPassword/forgotPassword';
import { ResetPasswordFormData } from '@/components/auth/ResetPassword/resetPassword';

export const signUpUser = createAsyncThunk(
  "user/signUpUser",
  async (data: SignUpFormData, thunkAPI) => {
    try {
      thunkAPI.dispatch(startLoadingActivity());
      const response = await http.post('/dads_auth/signup', data);
      return response.data;
    } catch (error) {
      return thunkAPI.rejectWithValue(error);
    } finally {
      thunkAPI.dispatch(stopLoadingActivity());
    }
  }
);

export const signInUser = createAsyncThunk(
  "user/signInUser",
  async (data: SignInFormData, thunkAPI) => {
    try {
      thunkAPI.dispatch(startLoadingActivity());
      const response = await http.post('/dads_auth/signin', data);
      console.log("response signin", response)
      if (response.status === 200) {
        setCookie('access_token', response?.data?.access_token, 10);
        thunkAPI.dispatch(getAuthUserData());
      }
      if (data.remember) {
        setCookie("email", data?.email);
        setCookie("password", data?.password);
      }
      return response.data;
    } catch (error) {
      return thunkAPI.rejectWithValue(error);
    } finally {
      thunkAPI.dispatch(stopLoadingActivity());
    }
  }
);

export const forgotPassword = createAsyncThunk(
  "user/forgotPassword",
  async (data: ForgotPasswordFormData, thunkAPI) => {
    try {
      thunkAPI.dispatch(startLoadingActivity());
      const response = await http.post('/dads_auth/forgot-password', data);
      return response.data;
    } catch (error) {
      return thunkAPI.rejectWithValue(error);
    } finally {
      thunkAPI.dispatch(stopLoadingActivity());
    }
  }
);
export const resetPassword = createAsyncThunk(
  "user/resetPassword",
  async (data: ResetPasswordFormData, thunkAPI) => {
    try {
      thunkAPI.dispatch(startLoadingActivity());
      const response = await http.post('/dads_auth/reset-password', data);
      return response.data;
    } catch (error) {
      return thunkAPI.rejectWithValue(error);
    } finally {
      thunkAPI.dispatch(stopLoadingActivity());
    }
  }
);

export const getAuthUserData = createAsyncThunk(
  "user/getAuthUserData",
  async (_, thunkAPI) => {
    try {
      thunkAPI.dispatch(startLoadingActivity());
      const response = await http.get('/dads_auth/me');
      if (response.status === 200) {
        return response.data;
      }
    } catch (error) {
      const message =
        error.response?.data?.detail ||
        error.message ||
        "Failed to fetch user data";
      return thunkAPI.rejectWithValue(message);
    } finally {
      thunkAPI.dispatch(stopLoadingActivity());
    }
  }
);

export const logoutAccount = createAsyncThunk(
  "user/logoutAccount",
  async (_, thunkAPI) => {
    try {
      thunkAPI.dispatch(startLoadingActivity());
      const response = await http.post('/dads_auth/logout');
      console.log("response ", response);
      if (response.status === 200) {
        return response.data;
      }
    } catch (error) {
      return thunkAPI.rejectWithValue(error);
    } finally {
      thunkAPI.dispatch(stopLoadingActivity());
    }
  }
);

interface tekmetricDataTypes {
  loading: boolean,
  name: string,
  email: string,
  isAuthenticated: false,
  authUserData: UserType
}

const initialState: tekmetricDataTypes = {
  loading: false,
  name: '',
  email: '',
  isAuthenticated: false,
  authUserData: null,
};

const userSlice = createSlice({
  name: 'user',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(getAuthUserData.pending, (state) => {
        state.loading = true;
      })
      .addCase(getAuthUserData.fulfilled, (state, action) => {
        state.loading = false;
        state.authUserData = action?.payload;
      })
      .addCase(getAuthUserData.rejected, (state, action) => {
        state.loading = false;
      })
  }
});

export default userSlice.reducer;