import {useAuth} from '../context/AuthContext';
import {motion} from 'motion/react';
import {ArrowRight, Sparkles, Shield, Zap} from 'lucide-react';

export default function Login() {
  const {guestSignIn} = useAuth();

  return (
    <div className="min-h-screen bg-indigo-600 flex items-center justify-center p-6 font-sans relative overflow-hidden">
      {/* Abstract Background Decor */}
      <div className="absolute top-0 left-0 w-full h-full opacity-20 pointer-events-none">
        <div className="absolute top-[-20%] left-[-10%] w-[70%] h-[70%] bg-white rounded-full blur-[150px]" />
        <div className="absolute bottom-[-20%] right-[-10%] w-[70%] h-[70%] bg-indigo-400 rounded-full blur-[150px]" />
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md w-full bg-white rounded-[40px] shadow-2xl p-10 text-center relative z-10"
        id="welcome-card"
      >
        <div className="mb-10">
          <div className="h-16 w-16 bg-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg shadow-indigo-200">
            <span className="text-white font-black text-2xl tracking-tighter">EL</span>
          </div>
          <h1 className="text-4xl font-black text-gray-900 tracking-tight mb-4">Emblock Workspace</h1>
          <p className="text-gray-500 font-medium leading-relaxed">
            Secure collaborative environment for innovation leaders.
          </p>
        </div>

        <button 
          onClick={guestSignIn}
          className="w-full h-18 bg-indigo-600 hover:bg-black text-white font-black text-xl rounded-2xl shadow-xl shadow-indigo-200 transition-all active:scale-95 flex items-center justify-center group"
          id="enter-workspace-btn"
        >
          Enter Workspace
          <ArrowRight className="ml-3 h-6 w-6 text-indigo-300 group-hover:text-white group-hover:translate-x-1 transition-all" />
        </button>

        <div className="mt-12 text-[10px] font-black tracking-widest text-gray-300 uppercase">
          Emblock Systems • Secure Access
        </div>
      </motion.div>
    </div>
  );
}
