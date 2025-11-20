import React, { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Eye, EyeOff, Mail, Lock, User, ChevronLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Link, useNavigate } from 'react-router-dom';
import { Checkbox } from '@/components/ui/checkbox';
import { signUpUser } from '@/store/user/userSlice';
import { useAppDispatch } from '@/store/store';
import { useToast } from '@/hooks/use-toast';

const signUpSchema = z.object({
    first_name: z.string().min(2, 'First name must be at least 2 characters'),
    last_name: z.string().min(2, 'Last name must be at least 2 characters'),
    email: z.string().email('Please enter a valid email address'),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    terms: z.boolean().optional()
});

export type SignUpFormData = z.infer<typeof signUpSchema>;

const SignUpForm = () => {
    const [showPassword, setShowPassword] = useState(false);
    const [submitSuccess, setSubmitSuccess] = useState(false);
    const navigate = useNavigate();
    const dispatch = useAppDispatch();
    const { toast } = useToast();
    const {
        register,
        handleSubmit,
        control,
        formState: { errors, isSubmitting },
    } = useForm<SignUpFormData>({
        resolver: zodResolver(signUpSchema),
    });

    const onSubmit = async (data: SignUpFormData) => {
        setSubmitSuccess(true);
        const result = await dispatch(signUpUser(data));
        if (signUpUser.fulfilled.match(result)) {
            setSubmitSuccess(false);
            toast({ title: "Account created!", description: "Your account has been created successfully. You can now sign in.", });
            navigate("/signin");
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
                            <User className="w-32 h-32 text-white/80" />
                        </div>
                        <h1 className="text-4xl font-bold mb-4">Join Us Today</h1>
                        <p className="text-xl text-white/90">Create your account to get started</p>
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
                                Sign Up
                            </h1>
                            <p className="text-center pb-8 text-gray-600">
                                Already have an account?{' '}
                                <Link to="/signin" className="text-blue-600 hover:underline font-medium">
                                    Sign In
                                </Link>
                            </p>

                            {submitSuccess && (
                                <Alert className="mb-6 bg-green-50 border-green-200">
                                    <AlertDescription className="text-green-800">
                                        Account created successfully! Welcome aboard.
                                    </AlertDescription>
                                </Alert>
                            )}

                            <form onSubmit={handleSubmit(onSubmit)}>
                                {/* First Name and Last Name Row */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                                    <div className="space-y-2">
                                        <Label htmlFor="first_name" className="text-sm font-medium text-gray-700">
                                            First Name
                                        </Label>
                                        <div className="relative">
                                            <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                                            <Input
                                                id="first_name"
                                                type="text"
                                                placeholder="John"
                                                className={`pl-10 h-10 ${errors.first_name ? 'border-red-600' : ''}`}
                                                {...register('first_name')}
                                            />
                                        </div>
                                        {errors.first_name && (
                                            <p className="text-sm text-red-600">{errors?.first_name.message}</p>
                                        )}
                                    </div>

                                    <div className="space-y-2">
                                        <Label htmlFor="last_name" className="text-sm font-medium text-gray-700">
                                            Last Name
                                        </Label>
                                        <div className="relative">
                                            <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                                            <Input
                                                id="last_name"
                                                type="text"
                                                placeholder="Doe"
                                                className={`pl-10 h-10 ${errors?.last_name ? 'border-red-600' : ''}`}
                                                {...register('last_name')}
                                            />
                                        </div>
                                        {errors.last_name && (
                                            <p className="text-sm text-red-600">{errors.last_name.message}</p>
                                        )}
                                    </div>
                                </div>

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

                                {/* Password Field */}
                                <div className="space-y-2 mb-6">
                                    <Label htmlFor="password" className="text-sm font-medium text-gray-700">
                                        Password
                                    </Label>
                                    <div className="relative">
                                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                                        <Input
                                            id="password"
                                            type={showPassword ? 'text' : 'password'}
                                            placeholder="Enter your password"
                                            className={`pl-10 pr-12 h-10 ${errors?.password ? 'border-red-600' : ''}`}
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

                                {/* Terms and Conditions */}
                                <div className="flex items-start mb-6">
                                    <Controller
                                        name="terms"
                                        control={control}
                                        render={({ field }) => (
                                            <Checkbox
                                                id="terms"
                                                checked={field.value}
                                                onCheckedChange={(checked) => field.onChange(!!checked)}
                                            />
                                        )}
                                    />
                                    <Label
                                        htmlFor="terms"
                                        className="ml-2 text-sm font-normal text-gray-600"
                                    >
                                        I agree to the{' '}
                                        <Link to="#" className="text-blue-600 hover:underline">
                                            Terms and Conditions
                                        </Link>{' '}
                                        and{' '}
                                        <Link to="#" className="text-blue-600 hover:underline">
                                            Privacy Policy
                                        </Link>
                                    </Label>
                                </div>

                                {/* Submit Button */}
                                <Button
                                    type="submit"
                                    disabled={isSubmitting}
                                    onClick={handleSubmit(onSubmit)}
                                    className="w-full h-12 bg-blue-600 hover:bg-blue-700 text-white font-medium text-base"
                                >
                                    {isSubmitting ? 'Creating account...' : 'Sign Up'}
                                </Button>
                            </form>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default SignUpForm;