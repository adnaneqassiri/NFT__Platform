import { Hexagon, ArrowUpRight } from "lucide-react";
import { motion } from "framer-motion";

export default function App() {
  return (
    <main className="min-h-screen flex items-center
      justify-center bg-zinc-950 text-white">

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="text-center px-6"
      >
        <Hexagon
          size={64}
          className="mx-auto mb-6 text-violet-500"
        />

        <h1 className="text-6xl font-bold tracking-tight">
          Art<span className="text-violet-500">Chain</span>
        </h1>

        <p className="mt-4 text-zinc-400">
          Decentralized NFT Marketplace
        </p>

        <div className="mt-8 inline-flex items-center gap-2
          rounded-full border border-emerald-500/30
          bg-emerald-500/10 px-5 py-2 text-emerald-400">

          <span className="h-2 w-2 rounded-full
            bg-emerald-400" />

          Frontend ready
          <ArrowUpRight size={16} />
        </div>
      </motion.div>
    </main>
  );
}