import dynamic from 'next/dynamic';
import { Navigation } from 'lucide-react';

const AuthForm = dynamic(() => import('@/components/auth/AuthForm').then(mod => mod.AuthForm), {
  ssr: false,
});

export default function SignupPage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-gradient-to-br from-background via-background to-primary/5">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-primary/10 via-transparent to-transparent pointer-events-none" />
      
      <div className="relative z-10 flex flex-col items-center space-y-8">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-xl bg-primary/10 border border-primary/20">
            <Navigation className="h-8 w-8 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">AI Traffic Agent</h1>
            <p className="text-sm text-muted-foreground">Smart Navigation System</p>
          </div>
        </div>
        
        <AuthForm mode="signup" />
      </div>
    </div>
  );
}

