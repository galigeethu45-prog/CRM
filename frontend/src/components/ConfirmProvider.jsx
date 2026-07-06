import { useState, createContext, useContext } from 'react';
import ConfirmModal from './modals/ConfirmModal';

const ConfirmContext = createContext();

export function ConfirmProvider({ children }) {
  const [modal, setModal] = useState({ isOpen: false, title: '', message: '', variant: 'info', confirmText: 'Confirm', resolve: null });

  const confirm = ({ title, message, variant = 'info', confirmText = 'Confirm' }) => {
    return new Promise((resolve) => {
      setModal({ isOpen: true, title, message, variant, confirmText, resolve });
    });
  };

  const handleConfirm = () => {
    modal.resolve(true);
    setModal({ ...modal, isOpen: false });
  };

  const handleClose = () => {
    modal.resolve(false);
    setModal({ ...modal, isOpen: false });
  };

  return (
    <ConfirmContext.Provider value={{ confirm }}>
      {children}
      <ConfirmModal
        isOpen={modal.isOpen}
        onClose={handleClose}
        onConfirm={handleConfirm}
        title={modal.title}
        message={modal.message}
        variant={modal.variant}
        confirmText={modal.confirmText}
      />
    </ConfirmContext.Provider>
  );
}

export function useConfirm() {
  const context = useContext(ConfirmContext);
  if (!context) {
    // Fallback - use window.confirm if not wrapped
    return { confirm: async ({ title }) => window.confirm(title) };
  }
  return context;
}
