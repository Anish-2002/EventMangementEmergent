import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { Button } from '../components/ui/button';
import { useAuth } from '../context/AuthContext';
import { Calendar, Users, QrCode, Sparkles, ArrowRight, Ticket, Globe } from 'lucide-react';
import { motion } from 'framer-motion';

export default function HomePage() {
    const { isAuthenticated } = useAuth();
    const navigate = useNavigate();

    const features = [
        {
            icon: <Ticket className="w-6 h-6" />,
            title: 'Instant QR Tickets',
            description: 'Digital tickets with QR codes delivered instantly to your device.'
        },
        {
            icon: <Users className="w-6 h-6" />,
            title: 'Audience Insights',
            description: 'Track your past attendees and announce new events to loyal fans.'
        },
        {
            icon: <QrCode className="w-6 h-6" />,
            title: 'Mobile Check-in',
            description: 'Scan tickets with your phone. No special hardware needed.'
        },
        {
            icon: <Globe className="w-6 h-6" />,
            title: 'Wallet Integration',
            description: 'Add tickets to Apple or Google Wallet for easy access.'
        }
    ];

    return (
        <Layout>
            {/* Hero Section */}
            <section className="relative min-h-[90vh] flex items-center overflow-hidden">
                {/* Background */}
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-emerald-900/20 via-background to-background" />
                <div 
                    className="absolute inset-0 opacity-30"
                    style={{
                        backgroundImage: `url("https://images.unsplash.com/photo-1709731191876-899e32264420?crop=entropy&cs=srgb&fm=jpg&w=1920&q=80")`,
                        backgroundSize: 'cover',
                        backgroundPosition: 'center',
                        filter: 'brightness(0.3)'
                    }}
                />

                <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
                        <div className="lg:col-span-7">
                            <motion.div
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.6 }}
                            >
                                <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-sm mb-6">
                                    <Sparkles className="w-4 h-4" />
                                    Eco-Modern Event Platform
                                </span>
                                <h1 className="font-display text-5xl md:text-7xl font-bold text-white leading-tight tracking-tight">
                                    Events that
                                    <span className="text-emerald-400"> grow </span>
                                    with you
                                </h1>
                                <p className="text-xl text-muted-foreground mt-6 max-w-xl leading-relaxed">
                                    Create, manage, and sell tickets to your events. Build your audience. 
                                    Nectar makes event management sustainable and effortless.
                                </p>
                                <div className="flex flex-wrap gap-4 mt-8">
                                    {isAuthenticated ? (
                                        <Button
                                            size="lg"
                                            onClick={() => navigate('/events')}
                                            className="bg-emerald-500 hover:bg-emerald-600 text-black font-medium rounded-full px-8 glow-emerald"
                                            data-testid="hero-browse-events"
                                        >
                                            Browse Events
                                            <ArrowRight className="w-5 h-5 ml-2" />
                                        </Button>
                                    ) : (
                                        <>
                                            <Button
                                                size="lg"
                                                onClick={() => navigate('/register')}
                                                className="bg-emerald-500 hover:bg-emerald-600 text-black font-medium rounded-full px-8 glow-emerald"
                                                data-testid="hero-get-started"
                                            >
                                                Get Started
                                                <ArrowRight className="w-5 h-5 ml-2" />
                                            </Button>
                                            <Button
                                                size="lg"
                                                variant="outline"
                                                onClick={() => navigate('/events')}
                                                className="rounded-full px-8 border-white/20 hover:bg-white/10"
                                                data-testid="hero-explore"
                                            >
                                                Explore Events
                                            </Button>
                                        </>
                                    )}
                                </div>
                            </motion.div>
                        </div>

                        <div className="lg:col-span-5 hidden lg:block">
                            <motion.div
                                initial={{ opacity: 0, scale: 0.9 }}
                                animate={{ opacity: 1, scale: 1 }}
                                transition={{ duration: 0.6, delay: 0.2 }}
                                className="relative"
                            >
                                <div className="glass rounded-2xl p-6 shadow-2xl">
                                    <div className="aspect-[4/5] rounded-xl overflow-hidden">
                                        <img 
                                            src="https://images.unsplash.com/photo-1626771653769-c7d3dd810e33?crop=entropy&cs=srgb&fm=jpg&w=600&q=80"
                                            alt="Event"
                                            className="w-full h-full object-cover"
                                        />
                                    </div>
                                    <div className="mt-4">
                                        <h3 className="font-display text-lg font-semibold text-white">Sunset Yoga Session</h3>
                                        <p className="text-sm text-muted-foreground mt-1">
                                            <Calendar className="w-4 h-4 inline mr-1" />
                                            Tomorrow at 6:00 PM
                                        </p>
                                        <div className="flex items-center justify-between mt-4">
                                            <span className="text-amber-400 font-semibold">$25</span>
                                            <span className="text-xs text-emerald-400 bg-emerald-400/10 px-2 py-1 rounded-full">12 spots left</span>
                                        </div>
                                    </div>
                                </div>
                            </motion.div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Features Section */}
            <section className="py-24 bg-card/50">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="text-center mb-16">
                        <h2 className="font-display text-3xl md:text-4xl font-bold text-white">
                            Everything you need to run
                            <span className="text-emerald-400"> successful events</span>
                        </h2>
                        <p className="text-muted-foreground mt-4 max-w-2xl mx-auto">
                            From ticket sales to check-in, Nectar has you covered with modern tools that just work.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                        {features.map((feature, index) => (
                            <motion.div
                                key={index}
                                initial={{ opacity: 0, y: 20 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.5, delay: index * 0.1 }}
                                viewport={{ once: true }}
                                className="group p-6 rounded-2xl bg-card border border-white/5 hover:border-emerald-500/50 transition-all duration-300"
                            >
                                <div className="w-12 h-12 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-400 group-hover:bg-emerald-500 group-hover:text-black transition-all">
                                    {feature.icon}
                                </div>
                                <h3 className="font-display text-lg font-semibold text-white mt-4">{feature.title}</h3>
                                <p className="text-muted-foreground mt-2 text-sm leading-relaxed">{feature.description}</p>
                            </motion.div>
                        ))}
                    </div>
                </div>
            </section>

            {/* CTA Section */}
            <section className="py-24">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-900/50 to-emerald-950/50 border border-emerald-500/20 p-12 md:p-16">
                        <div className="relative z-10 text-center">
                            <h2 className="font-display text-3xl md:text-5xl font-bold text-white">
                                Ready to host your next event?
                            </h2>
                            <p className="text-emerald-100/70 mt-4 text-lg max-w-2xl mx-auto">
                                Join thousands of organizers who trust Nectar to power their events.
                            </p>
                            <Button
                                size="lg"
                                onClick={() => navigate('/register')}
                                className="mt-8 bg-white hover:bg-white/90 text-emerald-900 font-medium rounded-full px-8"
                                data-testid="cta-start-free"
                            >
                                Start Free
                                <ArrowRight className="w-5 h-5 ml-2" />
                            </Button>
                        </div>
                        <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/20 rounded-full blur-3xl" />
                        <div className="absolute bottom-0 left-0 w-64 h-64 bg-amber-500/10 rounded-full blur-3xl" />
                    </div>
                </div>
            </section>
        </Layout>
    );
}
