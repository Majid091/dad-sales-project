import React, { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Eye, EyeOff, Mail, Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Link, useNavigate } from 'react-router-dom';
import { Checkbox } from '@/components/ui/checkbox';
import { useAppDispatch } from '@/store/store';
import { signInUser } from '@/store/user/userSlice';
import { useToast } from '@/hooks/use-toast';

const signInSchema = z.object({
    email: z.string().email('Please enter a valid email address'),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    remember: z.boolean().optional()
});

const defaultValues = {
    email: "",
    password: "",
    remember: false
}

export type SignInFormData = z.infer<typeof signInSchema>;

const SignInForm = () => {
    const [showPassword, setShowPassword] = useState(false);
    const [submitSuccess, setSubmitSuccess] = useState(false);



    const dispatch = useAppDispatch();
    const navigate = useNavigate();
    const { toast } = useToast();
    const {
        register,
        handleSubmit,
        control,
        formState: { errors, isSubmitting },
    } = useForm<SignInFormData>({
        defaultValues,
        resolver: zodResolver(signInSchema),
    });

    const onSubmit = async (data: SignInFormData) => {
        // API call
        console.log('Form submitted:', data);
        setSubmitSuccess(true);
        const result = await dispatch(signInUser(data));
        if (signInUser.fulfilled.match(result)) {
            toast({ title: "Welcome back!", description: "You have signed in successfully." });
            setSubmitSuccess(false);
            navigate("/dashboard");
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
                            <Lock className="w-32 h-32 text-white/80" />
                        </div>
                        <h1 className="text-4xl font-bold mb-4">Welcome Back</h1>
                        <p className="text-xl text-white/90">Sign in to continue to your account</p>
                    </div>
                </div>
            </div>

            {/* Right Section - Form */}
            <div className="flex-1 flex items-center justify-center bg-gray-50">
                <div className="w-full">
                    <div className="rounded-2xl p-2">
                        <div className="mx-0 sm:mx-6 lg:mx-20">
                            <div className="mb-8">
                                <h2 className="text-3xl font-bold text-gray-900 mb-2 text-center">Sign In</h2>
                                <p className="text-gray-600 text-center">Enter your credentials to access your account</p>
                            </div>

                            {submitSuccess && (
                                <Alert className="mb-6 bg-green-50 border-green-200">
                                    <AlertDescription className="text-green-800">
                                        Sign in successful! Welcome back.
                                    </AlertDescription>
                                </Alert>
                            )}

                            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 mx-auto">
                                {/* Email Field */}
                                <div className="space-y-1">
                                    <Label htmlFor="email" className="text-sm font-medium text-gray-700">
                                        Email Address
                                    </Label>
                                    <div className="relative">
                                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                                        <Input
                                            id="email"
                                            type="email"
                                            placeholder="you@example.com"
                                            className={`pl-10 h-10 ${errors.email ? 'border-red-600' : ''}`}
                                            {...register('email')}
                                        />
                                    </div>
                                    {errors.email && (
                                        <p className="text-sm text-red-600">{errors.email.message}</p>
                                    )}
                                </div>

                                {/* Password Field */}
                                <div className="space-y-2">
                                    <Label htmlFor="password" className="text-sm font-medium text-gray-700">
                                        Password
                                    </Label>
                                    <div className="relative">
                                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                                        <Input
                                            id="password"
                                            type={showPassword ? 'text' : 'password'}
                                            placeholder="Enter your password"
                                            className={`pl-10 pr-12 h-10 ${errors.password ? 'border-red-600' : ''}`}
                                            {...register('password')}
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
                                    {errors.password && (
                                        <p className="text-sm text-red-600">{errors.password.message}</p>
                                    )}
                                </div>

                                {/* Forgot Password Link */}
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center">
                                        <Controller
                                            name="remember"
                                            control={control}
                                            render={({ field }) => (
                                                <Checkbox
                                                    id="remember"
                                                    checked={field.value}
                                                    onCheckedChange={(checked) => field.onChange(!!checked)}
                                                />
                                            )}
                                        />
                                        <Label
                                            htmlFor="remember"
                                            className="ml-2 text-sm font-normal text-gray-600"
                                        >
                                            Remember me
                                        </Label>
                                    </div>
                                    <Link to="/forgot-password" className="text-sm text-blue-600 hover:text-blue-700 font-medium">
                                        Forgot password?
                                    </Link>
                                </div>

                                {/* Submit Button */}
                                <Button
                                    type="submit"
                                    disabled={isSubmitting}
                                    className="w-full h-12 bg-blue-600 hover:bg-blue-700 text-white font-medium text-base"
                                >
                                    {isSubmitting ? 'Signing in...' : 'Sign In'}
                                </Button>
                            </form>

                            {/* Sign Up Link */}
                            <div className="mt-6 text-center">
                                <p className="text-sm text-gray-600">
                                    Don't have an account?{' '}
                                    <Link to="/signup" className="text-blue-600 hover:text-blue-700 font-medium">
                                        Sign up
                                    </Link>
                                </p>
                            </div>

                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default SignInForm;