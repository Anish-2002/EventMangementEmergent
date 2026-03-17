import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Layout } from '../components/Layout';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Ticket, Mail, Lock, User, ArrowRight, ArrowLeft, Sparkles, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';
import { motion } from 'framer-motion';

export default function AttendeeAuthPage() {
    const [mode, setMode] = useState('register'); // register or login
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [name, setName] = useState('');
    const [loading, setLoading] = useState(false);
    const { login, register, isAuthenticated } = useAuth();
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
            if (mode === 'register') {
                await register(email, password, name, 'attendee');
                toast.success('Welcome to Nectar!');
            } else {
                await login(email, password);
                toast.success('Welcome back!');
            }
            navigate(redirect);
        } catch (error) {
            toast.error(error.response?.data?.detail || `${mode === 'register' ? 'Registration' : 'Login'} failed`);
        } finally {
            setLoading(false);
        }
    };

    return (
        <Layout>
            <div className="min-h-[calc(100vh-4rem)] flex">
                {/* Left side - Form */}
                <div className="flex-1 flex items-center justify-center px-4 py-12">
                    <div className="w-full max-w-md">
                        <Button
                            variant="ghost"
                            onClick={() => navigate('/get-started')}
                            className="mb-6 -ml-2"
                        >
                            <ArrowLeft className="w-4 h-4 mr-2" />
                            Back
                        </Button>

                        <div className="mb-8">
                            <div className="w-14 h-14 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-400 mb-4">
                                <Ticket className="w-7 h-7" />
                            </div>
                            <h1 className="font-display text-3xl font-bold text-white">
                                {mode === 'register' ? 'Create your account' : 'Welcome back'}
                            </h1>
                            <p className="text-muted-foreground mt-2">
                                {mode === 'register' 
                                    ? 'Start discovering amazing events' 
                                    : 'Sign in to access your tickets'}
                            </p>
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-5">
                            {mode === 'register' && (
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
                                            className="pl-10 h-12 bg-card border-border"
                                            required
                                            data-testid="attendee-name"
                                        />
                                    </div>
                                </div>
                            )}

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
                                        className="pl-10 h-12 bg-card border-border"
                                        required
                                        data-testid="attendee-email"
                                    />
                                </div>
                            </div>

                            <div className="space-y-2">
                                <div className="flex items-center justify-between">
                                    <Label htmlFor="password" className="text-white">Password</Label>
                                    {mode === 'login' && (
                                        <a 
                                            href="/forgot-password" 
                                            className="text-sm text-emerald-400 hover:underline"
                                            data-testid="attendee-forgot-password"
                                        >
                                            Forgot password?
                                        </a>
                                    )}
                                </div>
                                <div className="relative">
                                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                                    <Input
                                        id="password"
                                        type="password"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        placeholder="••••••••"
                                        className="pl-10 h-12 bg-card border-border"
                                        required
                                        minLength={6}
                                        data-testid="attendee-password"
                                    />
                                </div>
                            </div>

                            <Button
                                type="submit"
                                className="w-full h-12 bg-emerald-500 hover:bg-emerald-600 text-black font-medium rounded-full glow-emerald"
                                disabled={loading}
                                data-testid="attendee-submit"
                            >
                                {loading ? 'Please wait...' : (mode === 'register' ? 'Create Account' : 'Sign In')}
                                <ArrowRight className="w-4 h-4 ml-2" />
                            </Button>
                        </form>

                        <div className="text-center mt-6 space-y-2">
                        <p className="text-muted-foreground">
                            {mode === 'register' ? (
                                <>
                                    Already have an account?{' '}
                                    <button 
                                        onClick={() => setMode('login')} 
                                        className="text-emerald-400 hover:underline"
                                    >
                                        Sign in
                                    </button>
                                </>
                            ) : (
                                <>
                                    New to Nectar?{' '}
                                    <button 
                                        onClick={() => setMode('register')} 
                                        className="text-emerald-400 hover:underline"
                                    >
                                        Create account
                                    </button>
                                </>
                            )}
                        </p>
                        <p className="text-sm text-muted-foreground">
                            <a href="/forgot-password" className="text-emerald-400/70 hover:text-emerald-400 hover:underline">
                                Forgot your password?
                            </a>
                        </p>
                    </div>
                    </div>
                </div>

                {/* Right side - Info */}
                <div className="hidden lg:flex flex-1 bg-gradient-to-br from-emerald-900/30 to-emerald-950/30 items-center justify-center p-12">
                    <motion.div
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="max-w-md"
                    >
                        <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-sm mb-6">
                            <Sparkles className="w-4 h-4" />
                            For Event Attendees
                        </span>
                        <h2 className="font-display text-3xl font-bold text-white mb-6">
                            Your next great experience awaits
                        </h2>
                        <ul className="space-y-4">
                            <li className="flex items-start gap-3">
                                <CheckCircle className="w-5 h-5 text-emerald-400 mt-0.5" />
                                <div>
                                    <p className="text-white font-medium">Instant Digital Tickets</p>
                                    <p className="text-sm text-muted-foreground">Get your QR ticket instantly after booking</p>
                                </div>
                            </li>
                            <li className="flex items-start gap-3">
                                <CheckCircle className="w-5 h-5 text-emerald-400 mt-0.5" />
                                <div>
                                    <p className="text-white font-medium">Wallet Integration</p>
                                    <p className="text-sm text-muted-foreground">Add tickets to Apple or Google Wallet</p>
                                </div>
                            </li>
                            <li className="flex items-start gap-3">
                                <CheckCircle className="w-5 h-5 text-emerald-400 mt-0.5" />
                                <div>
                                    <p className="text-white font-medium">Automatic Refunds</p>
                                    <p className="text-sm text-muted-foreground">Get refunded automatically if events are cancelled</p>
                                </div>
                            </li>
                        </ul>
                    </motion.div>
                </div>
            </div>
        </Layout>
    );
}
