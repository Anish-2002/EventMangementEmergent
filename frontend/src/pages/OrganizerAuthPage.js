import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Layout } from '../components/Layout';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Calendar, Mail, Lock, User, ArrowRight, ArrowLeft, Sparkles, CheckCircle, Shield } from 'lucide-react';
import { toast } from 'sonner';
import { motion } from 'framer-motion';

export default function OrganizerAuthPage() {
    const [mode, setMode] = useState('register'); // register or login
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [name, setName] = useState('');
    const [loading, setLoading] = useState(false);
    const { login, register, isAuthenticated, user } = useAuth();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const redirect = searchParams.get('redirect') || '/dashboard';

    useEffect(() => {
        if (isAuthenticated && user?.role === 'organizer') {
            navigate(redirect);
        }
    }, [isAuthenticated, user, navigate, redirect]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            if (mode === 'register') {
                await register(email, password, name, 'organizer');
                toast.success('Welcome to Nectar! Let\'s create your first event.');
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
                {/* Left side - Info */}
                <div className="hidden lg:flex flex-1 bg-gradient-to-br from-amber-900/30 to-amber-950/30 items-center justify-center p-12">
                    <motion.div
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="max-w-md"
                    >
                        <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 text-sm mb-6">
                            <Sparkles className="w-4 h-4" />
                            For Event Organizers
                        </span>
                        <h2 className="font-display text-3xl font-bold text-white mb-6">
                            Grow your events with Nectar
                        </h2>
                        <ul className="space-y-4">
                            <li className="flex items-start gap-3">
                                <CheckCircle className="w-5 h-5 text-amber-400 mt-0.5" />
                                <div>
                                    <p className="text-white font-medium">Powerful Dashboard</p>
                                    <p className="text-sm text-muted-foreground">Track sales, manage attendees, and grow your audience</p>
                                </div>
                            </li>
                            <li className="flex items-start gap-3">
                                <CheckCircle className="w-5 h-5 text-amber-400 mt-0.5" />
                                <div>
                                    <p className="text-white font-medium">Mobile Check-in</p>
                                    <p className="text-sm text-muted-foreground">Scan QR codes with your phone - no special hardware needed</p>
                                </div>
                            </li>
                            <li className="flex items-start gap-3">
                                <CheckCircle className="w-5 h-5 text-amber-400 mt-0.5" />
                                <div>
                                    <p className="text-white font-medium">Audience Engagement</p>
                                    <p className="text-sm text-muted-foreground">Send updates and announcements to your followers</p>
                                </div>
                            </li>
                            <li className="flex items-start gap-3">
                                <Shield className="w-5 h-5 text-amber-400 mt-0.5" />
                                <div>
                                    <p className="text-white font-medium">Secure Payments</p>
                                    <p className="text-sm text-muted-foreground">Stripe-powered payments with automatic refund protection</p>
                                </div>
                            </li>
                        </ul>
                    </motion.div>
                </div>

                {/* Right side - Form */}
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
                            <div className="w-14 h-14 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-400 mb-4">
                                <Calendar className="w-7 h-7" />
                            </div>
                            <h1 className="font-display text-3xl font-bold text-white">
                                {mode === 'register' ? 'Start hosting events' : 'Organizer Sign In'}
                            </h1>
                            <p className="text-muted-foreground mt-2">
                                {mode === 'register' 
                                    ? 'Create your organizer account to get started' 
                                    : 'Access your organizer dashboard'}
                            </p>
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-5">
                            {mode === 'register' && (
                                <div className="space-y-2">
                                    <Label htmlFor="name" className="text-white">Organization / Your Name</Label>
                                    <div className="relative">
                                        <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                                        <Input
                                            id="name"
                                            type="text"
                                            value={name}
                                            onChange={(e) => setName(e.target.value)}
                                            placeholder="Acme Events or John Doe"
                                            className="pl-10 h-12 bg-card border-border"
                                            required
                                            data-testid="organizer-name"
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
                                        data-testid="organizer-email"
                                    />
                                </div>
                            </div>

                            <div className="space-y-2">
                                <div className="flex items-center justify-between">
                                    <Label htmlFor="password" className="text-white">Password</Label>
                                    {mode === 'login' && (
                                        <a 
                                            href="/forgot-password" 
                                            className="text-sm text-amber-400 hover:underline"
                                            data-testid="organizer-forgot-password"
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
                                        data-testid="organizer-password"
                                    />
                                </div>
                            </div>

                            <Button
                                type="submit"
                                className="w-full h-12 bg-amber-500 hover:bg-amber-600 text-black font-medium rounded-full glow-amber"
                                disabled={loading}
                                data-testid="organizer-submit"
                            >
                                {loading ? 'Please wait...' : (mode === 'register' ? 'Create Organizer Account' : 'Sign In')}
                                <ArrowRight className="w-4 h-4 ml-2" />
                            </Button>
                        </form>

                        <div className="text-center mt-6 space-y-2">
                        <p className="text-muted-foreground">
                            {mode === 'register' ? (
                                <>
                                    Already have an organizer account?{' '}
                                    <button 
                                        onClick={() => setMode('login')} 
                                        className="text-amber-400 hover:underline"
                                    >
                                        Sign in
                                    </button>
                                </>
                            ) : (
                                <>
                                    New to Nectar?{' '}
                                    <button 
                                        onClick={() => setMode('register')} 
                                        className="text-amber-400 hover:underline"
                                    >
                                        Create organizer account
                                    </button>
                                </>
                            )}
                        </p>
                        <p className="text-sm text-muted-foreground">
                            <a href="/forgot-password" className="text-amber-400/70 hover:text-amber-400 hover:underline">
                                Forgot your password?
                            </a>
                        </p>
                    </div>

                        <p className="text-center text-muted-foreground mt-4 text-sm">
                            Looking to attend events instead?{' '}
                            <a href="/join/attendee" className="text-emerald-400 hover:underline">
                                Join as attendee
                            </a>
                        </p>
                    </div>
                </div>
            </div>
        </Layout>
    );
}
