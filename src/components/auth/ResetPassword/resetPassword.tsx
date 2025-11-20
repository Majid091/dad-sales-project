import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { ChevronLeft, Lock, EyeOff, Eye, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAppDispatch } from '@/store/store';
import { resetPassword } from '@/store/user/userSlice';
import { useToast } from '@/hooks/use-toast';

const resetPasswordSchema = z.object({
    new_password: z.string().min(8, 'Password must be at least 8 characters'),
    confirm_password: z.string().min(8, 'Password must be at least 8 characters'),
    token: z.string().optional()
}).refine((data) => data.new_password === data.confirm_password, {
    message: "Passwords don't match",
    path: ["confirm_password"],
});

export type ResetPasswordFormData = z.infer<typeof resetPasswordSchema>;

const ResetPasswordForm = () => {
    const [submitSuccess, setSubmitSuccess] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const dispatch = useAppDispatch();
    const [searchParams] = useSearchParams();
    const { toast } = useToast();


    const {
        register,
        handleSubmit,
        formState: { errors, isSubmitting },
    } = useForm<ResetPasswordFormData>({
        resolver: zodResolver(resetPasswordSchema),
    });

    const onSubmit = async (data: ResetPasswordFormData) => {
        setSubmitSuccess(true);
        const token = searchParams.get("token");
        data.token = token;
        const result = dispatch(resetPassword(data));
        if (resetPassword.fulfilled.match(result)) {
            toast({ title: "Password updated", description: "Your password has been reset successfully. You can now log in.", });
            setSubmitSuccess(false);
        }
    };

    return (
        <div className="flex min-h-screen">
            {/* Left Section - Image */}
            <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-blue-600 to-purple-700 relative">
                <div className="absolute top-6 left-6 flex flex-row items-center gap-3">
                    <img
                        src="/assets/images/logo.svg"
                        alt="logo"
                        className="w-12 h-12"
                    />
                    <span className="font-bold text-white text-xl">
                        ECS AutoPayroll
                    </span>
                </div>
                <div className="flex items-center justify-center w-full p-12">
                    <div className="text-center text-white">
                        <div className="w-64 h-64 mx-auto mb-8 bg-white/10 backdrop-blur-sm rounded-2xl flex items-center justify-center">
                            <ShieldCheck className="w-32 h-32 text-white/80" />
                        </div>
                        <h1 className="text-4xl font-bold mb-4">Create New Password</h1>
                        <p className="text-xl text-white/90">Your account security is our priority</p>
                    </div>
                </div>
            </div>

            {/* Right Section - Form */}
            <div className="flex-1 flex items-center justify-center bg-gray-50">
                <div className="w-full">
                    <div className="rounded-2xl p-2">
                        <div className="mx-0 sm:mx-6 lg:mx-20">
                            <h4 className="pb-6">
                                <Link to="/signin" className="hover:text-blue-600 inline-flex items-center text-gray-600">
                                    <ChevronLeft className="w-5 h-5" />
                                    <span>Back</span>
                                </Link>
                            </h4>
                            <h1 className="text-center text-2xl xl:text-4xl font-semibold pb-2">
                                Set a New Password
                            </h1>
                            <p className="text-center text-gray-600">
                                Enter your new password below. Make sure
                            </p>
                            <p className="text-center pb-8 text-gray-600">
                                it's strong and secure.
                            </p>

                            {submitSuccess && (
                                <Alert className="mb-6 bg-green-50 border-green-200">
                                    <AlertDescription className="text-green-800">
                                        Password reset successfully! You can now sign in with your new password.
                                    </AlertDescription>
                                </Alert>
                            )}

                            <form onSubmit={handleSubmit(onSubmit)}>
                                {/* New Password Field */}
                                <div className="space-y-2 mb-6">
                                    <Label htmlFor="new_password" className="text-sm font-medium text-gray-700">
                                        Enter New Password
                                    </Label>
                                    <div className="relative">
                                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                                        <Input
                                            id="new_password"
                                            type={showPassword ? 'text' : 'password'}
                                            placeholder="Enter your password"
                                            className={`pl-10 pr-12 h-10 ${errors?.new_password ? 'border-red-600' : ''}`}
                                            {...register('new_password')}
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowPassword(!showPassword)}
                                            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                                        >
                                            {showPassword ? (
                                                <EyeOff className="w-5 h-5" />
                                            ) : (
                                                <Eye className="w-5 h-5" />
                                            )}
                                        </button>
                                    </div>
                                    {errors.new_password && (
                                        <p className="text-sm text-red-600">{errors?.new_password?.message}</p>
                                    )}
                                </div>

                                {/* New Password Field */}
                                <div className="space-y-2 mb-6">
                                    <Label htmlFor="password" className="text-sm font-medium text-gray-700">
                                        Confirm New Password
                                    </Label>
                                    <div className="relative">
                                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                                        <Input
                                            id="confirm_password"
                                            type={showPassword ? 'text' : 'password'}
                                            placeholder="Enter your password"
                                            className={`pl-10 pr-12 h-10 ${errors?.confirm_password ? 'border-red-600' : ''}`}
                                            {...register('confirm_password')}
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                                        >
                                            {showPassword ? (
                                                <EyeOff className="w-5 h-5" />
                                            ) : (
                                                <Eye className="w-5 h-5" />
                                            )}
                                        </button>
                                    </div>
                                    {errors.confirm_password && (
                                        <p className="text-sm text-red-600">{errors?.confirm_password?.message}</p>
                                    )}
                                </div>
                                {/* Submit Button */}
                                <Button
                                    type="submit"
                                    disabled={isSubmitting}
                                    onClick={handleSubmit(onSubmit)}
                                    className="w-full h-12 bg-blue-600 hover:bg-blue-700 text-white font-medium text-base"
                                >
                                    {isSubmitting ? 'Resetting password...' : 'Reset Password'}
                                </Button>
                            </form>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default ResetPasswordForm;