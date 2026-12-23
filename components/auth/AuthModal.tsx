"use client";

import "./auth-modal.css";
import { Suspense } from "react";
import { AnimatePresence, motion } from "motion/react";
import { FiX } from "react-icons/fi";
import ModalLayer from "@/components/common/ModalLayer";
import { useSheetMotion } from "@/hooks/useSheetMotion";
import AuthForm from "./AuthForm";

type Mode = "login" | "register";

type AuthModalProps = {
  open: boolean;
  mode: Mode;
  onClose: () => void;
  onSwitchMode: (next: Mode) => void;
};

export default function AuthModal({ open, ...dialog }: AuthModalProps) {
  return <AnimatePresence>{open ? <AuthDialog key="auth" {...dialog} /> : null}</AnimatePresence>;
}

function AuthDialog({ mode, onClose, onSwitchMode }: Omit<AuthModalProps, "open">) {
  const sheet = useSheetMotion();
  return (
    <ModalLayer lockScroll onClose={onClose} aria-label="Sign in or create an account">
      <div className="auth-modal-overlay" onClick={onClose}>
        <motion.div className="auth-modal-backdrop" data-sheet-backdrop aria-hidden="true" {...sheet.backdrop} />
        <motion.div className="auth-modal-shell" data-sheet {...sheet.panel} onClick={(e) => e.stopPropagation()}>
          <div className="auth-modal-panel">
            <span className="sheet-handle auth-modal-handle" aria-hidden="true" />
            <button
              type="button"
              className="auth-modal-close"
              aria-label="Close"
              onClick={onClose}
            >
              <FiX aria-hidden="true" />
            </button>

            <Suspense fallback={null}>
              <AuthForm
                mode={mode}
                onSuccess={onClose}
                onSwitchMode={onSwitchMode}
              />
            </Suspense>
          </div>
        </motion.div>
      </div>
    </ModalLayer>
  );
}
