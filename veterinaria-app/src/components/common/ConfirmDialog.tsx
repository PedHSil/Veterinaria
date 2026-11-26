import { useState } from 'react';
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
} from '@mui/material';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
}

/**
 * Diálogo de confirmação genérico, usado antes de qualquer exclusão no
 * sistema. Centraliza esse comportamento para não repetir o mesmo Dialog
 * em cada tela de detalhe.
 *
 * Se `onConfirm` falhar (ex: o servidor recusou a exclusão porque o registro
 * tem lançamento já pago - resposta 409 com a explicação), a mensagem do
 * servidor aparece aqui dentro. Antes o erro ficava sem tratamento: o clique
 * não fazia nada visível e o usuário não sabia o motivo.
 */
export default function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  destructive = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const handleConfirm = async () => {
    setError(null);
    setPending(true);
    try {
      await onConfirm();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível concluir a ação.');
    } finally {
      setPending(false);
    }
  };

  const handleCancel = () => {
    setError(null);
    onCancel();
  };

  return (
    <Dialog open={open} onClose={handleCancel} maxWidth="xs" fullWidth>
      <DialogTitle sx={{ fontWeight: 700 }}>{title}</DialogTitle>

      {(description || error) && (
        <DialogContent>
          {description && <DialogContentText>{description}</DialogContentText>}
          {error && (
            <Alert severity="error" sx={{ mt: description ? 2 : 0 }}>
              {error}
            </Alert>
          )}
        </DialogContent>
      )}

      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={handleCancel}>{cancelLabel}</Button>

        <Button
          onClick={handleConfirm}
          disabled={pending}
          variant="contained"
          color={destructive ? 'error' : 'primary'}
        >
          {confirmLabel}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
