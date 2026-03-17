import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '../components/ui/dropdown-menu';
import { Leaf, Menu, User, LogOut, Ticket, LayoutDashboard, CalendarPlus, ScanLine } from 'lucide-react';

export const Navbar = () => {
    const { user, logout, isAuthenticated } = useAuth();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate('/');
    };

    return (
        <nav className="fixed top-0 left-0 right-0 z-50 glass border-b border-white/5">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex justify-between items-center h-16">
                    <Link to="/" className="flex items-center gap-2 group" data-testid="nav-logo">
                        <div className="w-10 h-10 rounded-full bg-emerald-500 flex items-center justify-center glow-emerald">
                            <Leaf className="w-5 h-5 text-black" />
                        </div>
                        <span className="font-display text-xl font-bold text-white group-hover:text-emerald-400 transition-colors">
                            Nectar
                        </span>
                    </Link>

                    <div className="hidden md:flex items-center gap-6">
                        <Link 
                            to="/events" 
                            className="text-muted-foreground hover:text-white transition-colors"
                            data-testid="nav-browse-events"
                        >
                            Browse Events
                        </Link>
                        {isAuthenticated && user?.role === 'organizer' && (
                            <Link 
                                to="/dashboard" 
                                className="text-muted-foreground hover:text-white transition-colors"
                                data-testid="nav-dashboard"
                            >
                                Dashboard
                            </Link>
                        )}
                    </div>

                    <div className="flex items-center gap-4">
                        {isAuthenticated ? (
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button 
                                        variant="ghost" 
                                        className="flex items-center gap-2"
                                        data-testid="nav-user-menu"
                                    >
                                        <div className="w-8 h-8 rounded-full bg-emerald-500/20 border border-emerald-500/50 flex items-center justify-center">
                                            <User className="w-4 h-4 text-emerald-400" />
                                        </div>
                                        <span className="hidden sm:inline text-white">{user?.name}</span>
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="w-56 bg-popover border-border">
                                    <div className="px-2 py-2">
                                        <p className="text-sm font-medium text-white">{user?.name}</p>
                                        <p className="text-xs text-muted-foreground">{user?.email}</p>
                                        <span className="inline-block mt-1 text-xs px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 capitalize">
                                            {user?.role}
                                        </span>
                                    </div>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem onClick={() => navigate('/my-tickets')} data-testid="nav-my-tickets">
                                        <Ticket className="w-4 h-4 mr-2" />
                                        My Tickets
                                    </DropdownMenuItem>
                                    {user?.role === 'organizer' && (
                                        <>
                                            <DropdownMenuItem onClick={() => navigate('/dashboard')} data-testid="nav-dropdown-dashboard">
                                                <LayoutDashboard className="w-4 h-4 mr-2" />
                                                Dashboard
                                            </DropdownMenuItem>
                                            <DropdownMenuItem onClick={() => navigate('/create-event')} data-testid="nav-create-event">
                                                <CalendarPlus className="w-4 h-4 mr-2" />
                                                Create Event
                                            </DropdownMenuItem>
                                        </>
                                    )}
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem onClick={handleLogout} className="text-red-400" data-testid="nav-logout">
                                        <LogOut className="w-4 h-4 mr-2" />
                                        Logout
                                    </DropdownMenuItem>
                                </DropdownMenuContent>
                            </DropdownMenu>
                        ) : (
                            <div className="flex items-center gap-2">
                                <Button 
                                    variant="ghost" 
                                    onClick={() => navigate('/login')}
                                    data-testid="nav-login"
                                >
                                    Sign In
                                </Button>
                                <Button 
                                    onClick={() => navigate('/register')}
                                    className="bg-emerald-500 hover:bg-emerald-600 text-black font-medium rounded-full glow-emerald"
                                    data-testid="nav-register"
                                >
                                    Get Started
                                </Button>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </nav>
    );
};

export const Footer = () => {
    return (
        <footer className="border-t border-white/5 bg-black/40 py-12 mt-auto">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex flex-col md:flex-row justify-between items-center gap-6">
                    <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-emerald-500 flex items-center justify-center">
                            <Leaf className="w-4 h-4 text-black" />
                        </div>
                        <span className="font-display text-lg font-bold text-white">Nectar</span>
                    </div>
                    <div className="flex items-center gap-6 text-sm text-muted-foreground">
                        <Link to="/events" className="hover:text-white transition-colors">Events</Link>
                        <span className="text-border">|</span>
                        <span>© 2024 Nectar Events</span>
                    </div>
                </div>
            </div>
        </footer>
    );
};

export const Layout = ({ children }) => {
    return (
        <div className="min-h-screen flex flex-col bg-background">
            <Navbar />
            <main className="flex-1 pt-16">
                {children}
            </main>
            <Footer />
        </div>
    );
};
