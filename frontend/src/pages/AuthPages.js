import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { RadioGroup, RadioGroupItem } from '../components/ui/radio-group';
import { Layout } from '../components/Layout';
import { Leaf, Mail, Lock, User, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';

export default function LoginPage() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const { login, isAuthenticated } = useAuth();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const redirect = searchParams.get('redirect') || '/events';

    useEffect(() => {
        if (isAuthenticated) {
            navigate(redirect);
        }
    }, [isAuthenticated, navigate, redirect]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            await login(email, password);
            toast.success('Welcome back!');
            navigate(redirect);
        } catch (error) {
            toast.error(error.response?.data?.detail || 'Login failed');
        } finally {
            setLoading(false);
        }
    };

    return (
        <Layout>
            <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12">
                <div className="w-full max-w-md">
                    <div className="text-center mb-8">
                        <div className="w-16 h-16 rounded-full bg-emerald-500 flex items-center justify-center mx-auto mb-4 glow-emerald">
                            <Leaf className="w-8 h-8 text-black" />
                        </div>
                        <h1 className="font-display text-3xl font-bold text-white">Welcome Back</h1>
                        <p className="text-muted-foreground mt-2">Sign in to your Nectar account</p>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-6">
                        <div className="space-y-2">
                            <Label htmlFor="email" className="text-white">Email</Label>
                            <div className="relative">
                                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                                <Input
                                    id="email"
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    placeholder="you@example.com"
                                    className="pl-10 bg-card border-border"
                                    required
                                    data-testid="login-email"
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="password" className="text-white">Password</Label>
                            <div className="relative">
                                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                                <Input
                                    id="password"
                                    type="password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="••••••••"
                                    className="pl-10 bg-card border-border"
                                    required
                                    data-testid="login-password"
                                />
                            </div>
                        </div>

                        <Button
                            type="submit"
                            className="w-full bg-emerald-500 hover:bg-emerald-600 text-black font-medium rounded-full glow-emerald h-12"
                            disabled={loading}
                            data-testid="login-submit"
                        >
                            {loading ? 'Signing in...' : 'Sign In'}
                            <ArrowRight className="w-4 h-4 ml-2" />
                        </Button>
                    </form>

                    <p className="text-center text-muted-foreground mt-6">
                        Don't have an account?{' '}
                        <a href="/register" className="text-emerald-400 hover:underline" data-testid="login-register-link">
                            Create one
                        </a>
                    </p>
                </div>
            </div>
        </Layout>
    );
}

export function RegisterPage() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [name, setName] = useState('');
    const [role, setRole] = useState('attendee');
    const [loading, setLoading] = useState(false);
    const { register, isAuthenticated } = useAuth();
    const navigate = useNavigate();

    useEffect(() => {
        if (isAuthenticated) {
            navigate('/events');
        }
    }, [isAuthenticated, navigate]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            await register(email, password, name, role);
            toast.success('Account created successfully!');
            navigate('/events');
        } catch (error) {
            toast.error(error.response?.data?.detail || 'Registration failed');
        } finally {
            setLoading(false);
        }
    };

    return (
        <Layout>
            <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12">
                <div className="w-full max-w-md">
                    <div className="text-center mb-8">
                        <div className="w-16 h-16 rounded-full bg-emerald-500 flex items-center justify-center mx-auto mb-4 glow-emerald">
                            <Leaf className="w-8 h-8 text-black" />
                        </div>
                        <h1 className="font-display text-3xl font-bold text-white">Join Nectar</h1>
                        <p className="text-muted-foreground mt-2">Create your account to get started</p>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-6">
                        <div className="space-y-2">
                            <Label htmlFor="name" className="text-white">Full Name</Label>
                            <div className="relative">
                                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                                <Input
                                    id="name"
                                    type="text"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    placeholder="John Doe"
                                    className="pl-10 bg-card border-border"
                                    required
                                    data-testid="register-name"
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="email" className="text-white">Email</Label>
                            <div className="relative">
                                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                                <Input
                                    id="email"
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    placeholder="you@example.com"
                                    className="pl-10 bg-card border-border"
                                    required
                                    data-testid="register-email"
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="password" className="text-white">Password</Label>
                            <div className="relative">
                                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                                <Input
                                    id="password"
                                    type="password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="••••••••"
                                    className="pl-10 bg-card border-border"
                                    required
                                    minLength={6}
                                    data-testid="register-password"
                                />
                            </div>
                        </div>

                        <div className="space-y-3">
                            <Label className="text-white">I want to</Label>
                            <RadioGroup value={role} onValueChange={setRole} className="flex gap-4">
                                <div className="flex-1">
                                    <div 
                                        className={`p-4 rounded-xl border cursor-pointer transition-all ${
                                            role === 'attendee' 
                                                ? 'border-emerald-500 bg-emerald-500/10' 
                                                : 'border-border bg-card hover:border-muted-foreground'
                                        }`}
                                        onClick={() => setRole('attendee')}
                                    >
                                        <RadioGroupItem value="attendee" id="attendee" className="sr-only" />
                                        <Label htmlFor="attendee" className="cursor-pointer">
                                            <p className="font-medium text-white">Attend Events</p>
                                            <p className="text-xs text-muted-foreground mt-1">Discover and book events</p>
                                        </Label>
                                    </div>
                                </div>
                                <div className="flex-1">
                                    <div 
                                        className={`p-4 rounded-xl border cursor-pointer transition-all ${
                                            role === 'organizer' 
                                                ? 'border-amber-500 bg-amber-500/10' 
                                                : 'border-border bg-card hover:border-muted-foreground'
                                        }`}
                                        onClick={() => setRole('organizer')}
                                    >
                                        <RadioGroupItem value="organizer" id="organizer" className="sr-only" />
                                        <Label htmlFor="organizer" className="cursor-pointer">
                                            <p className="font-medium text-white">Host Events</p>
                                            <p className="text-xs text-muted-foreground mt-1">Create and manage events</p>
                                        </Label>
                                    </div>
                                </div>
                            </RadioGroup>
                        </div>

                        <Button
                            type="submit"
                            className="w-full bg-emerald-500 hover:bg-emerald-600 text-black font-medium rounded-full glow-emerald h-12"
                            disabled={loading}
                            data-testid="register-submit"
                        >
                            {loading ? 'Creating account...' : 'Create Account'}
                            <ArrowRight className="w-4 h-4 ml-2" />
                        </Button>
                    </form>

                    <p className="text-center text-muted-foreground mt-6">
                        Already have an account?{' '}
                        <a href="/login" className="text-emerald-400 hover:underline" data-testid="register-login-link">
                            Sign in
                        </a>
                    </p>
                </div>
            </div>
        </Layout>
    );
}
