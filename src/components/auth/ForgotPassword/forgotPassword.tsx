import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Mail, ChevronLeft, KeyRound } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Link } from 'react-router-dom';
import { useAppDispatch } from '@/store/store';
import { forgotPassword } from '@/store/user/userSlice';
import { useToast } from '@/hooks/use-toast';

const forgotPasswordSchema = z.object({
    email: z.string().email('Please enter a valid email address'),
});

export type ForgotPasswordFormData = z.infer<typeof forgotPasswordSchema>;

const ForgotPasswordForm = () => {
    const [submitSuccess, setSubmitSuccess] = useState(false);
    const dispatch = useAppDispatch();
    const { toast } = useToast();

    const {
        register,
        handleSubmit,
        formState: { errors, isSubmitting },
    } = useForm<ForgotPasswordFormData>({
        resolver: zodResolver(forgotPasswordSchema),
    });

    const onSubmit = async (data: ForgotPasswordFormData) => {
        // Simulate API call
        console.log('Form submitted:', data);
        setSubmitSuccess(true);
        const result = dispatch(forgotPassword(data));
        if (forgotPassword.fulfilled.match(result)) {
            setSubmitSuccess(false);
            toast({ title: "Password reset email sent", description: "Check your inbox for instructions to reset your password." });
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
                            <KeyRound className="w-32 h-32 text-white/80" />
                        </div>
                        <h1 className="text-4xl font-bold mb-4">Reset Your Password</h1>
                        <p className="text-xl text-white/90">We'll help you get back into your account</p>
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
                                Forgot your password?
                            </h1>
                            <p className="text-center text-gray-600">
                                Enter your email address and we will share a
                            </p>
                            <p className="text-center pb-8 text-gray-600">
                                link to create a new password
                            </p>

                            {submitSuccess && (
                                <Alert className="mb-6 bg-green-50 border-green-200">
                                    <AlertDescription className="text-green-800">
                                        Password reset link sent! Check your email inbox.
                                    </AlertDescription>
                                </Alert>
                            )}

                            <form onSubmit={handleSubmit(onSubmit)}>
                                {/* Email Field */}
                                <div className="space-y-2 mb-6">
                                    <Label htmlFor="email" className="text-sm font-medium text-gray-700">
                                        Email Address
                                    </Label>
                                    <div className="relative">
                                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                                        <Input
                                            id="email"
                                            type="email"
                                            placeholder="you@example.com"
                                            className={`pl-10 h-10 ${errors?.email ? 'border-red-600' : ''}`}
                                            {...register('email')}
                                        />
                                    </div>
                                    {errors.email && (
                                        <p className="text-sm text-red-600">{errors.email.message}</p>
                                    )}
                                </div>
                                {/* Submit Button */}
                                <Button
                                    type="submit"
                                    disabled={isSubmitting}
                                    onClick={handleSubmit(onSubmit)}
                                    className="w-full h-12 bg-blue-600 hover:bg-blue-700 text-white font-medium text-base"
                                >
                                    {isSubmitting ? 'Sending...' : 'Send Reset Link'}
                                </Button>
                            </form>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default ForgotPasswordForm;