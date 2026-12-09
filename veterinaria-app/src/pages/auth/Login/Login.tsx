import { useEffect, useRef, useState, type CSSProperties, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  IconButton,
  InputAdornment,
  TextField,
  Typography,
} from "@mui/material";
import { alpha, keyframes, useTheme } from "@mui/material/styles";
import ArrowForwardRounded from "@mui/icons-material/ArrowForwardRounded";
import LockOutlineRounded from "@mui/icons-material/LockOutlineRounded";
import MailOutlineRounded from "@mui/icons-material/MailOutlineRounded";
import VisibilityOffOutlined from "@mui/icons-material/VisibilityOffOutlined";
import VisibilityOutlined from "@mui/icons-material/VisibilityOutlined";

import { useAuth } from "../../../hooks/useAuth";
import { DURATION, EASE_DRAWER, EASE_OUT, EASE_STANDARD } from "../../../theme/motion";
import logo from "../../../assets/giardellivet-logo.png";

/*
 * Tela de login - layout "editorial split":
 * - esquerda (desktop): painel da marca verde-floresta, com o logo numa
 *   placa bege no canto superior;
 * - direita: formulario num cartao "double-bezel" sobre fundo bege.
 *
 * Profundidade: fundo bege com brilhos radiais + granulado, painel da marca
 * com vinheta e sombra longa, cartao do formulario com uma "placa" atras
 * (efeito de pilha) e sombras em camadas tingidas de marrom (nada de preto
 * chapado).
 *
 * Movimento (tokens em src/theme/motion.ts):
 * - abertura: o painel da marca e revelado da esquerda pra direita
 *   (clip-path, curva de drawer), as linhas do titulo sobem por tras de uma
 *   mascara uma a uma e o formulario entra em cascata (60ms entre itens);
 * - login com sucesso: um circulo verde se expande a partir do botao
 *   "Entrar" cobrindo a tela, com o logo no centro, e so entao abre o
 *   painel - transicao da tela de login pro sistema.
 * A tela e vista uma vez por sessao, entao cabe animacao mais marcante.
 * Quem pede "reduzir movimento" no sistema recebe so fades curtos.
 */

// Paleta fixa do painel da marca (continua verde tambem no modo escuro - e
// a "assinatura" da clinica, nao uma superficie do tema).
const BRAND = {
  deep: "#14261A",
  base: "#1F3A25",
  sage: "rgba(110, 137, 107, 0.38)",
  gold: "#C4A06B",
  goldGlow: "rgba(196, 160, 107, 0.22)",
  cream: "#F3F1EA",
  creamMuted: "rgba(243, 241, 234, 0.7)",
  hairline: "rgba(243, 241, 234, 0.14)",
};

// Bege no lugar do branco (modo claro).
const SAND = {
  page: "#EEE7D9",
  paper: "#FAF6EE",
  plate: "#F6F0E3",
  ink: "84, 62, 30", // tinta das sombras (marrom, em vez de preto)
};

const SERIF = '"Instrument Serif", "Times New Roman", serif';

const GRAIN = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.55'/%3E%3C/svg%3E")`;

const riseIn = keyframes`
  from { opacity: 0; transform: translateY(14px); }
  to   { opacity: 1; transform: translateY(0); }
`;

const fadeIn = keyframes`
  from { opacity: 0; }
  to   { opacity: 1; }
`;

const panelWipe = keyframes`
  from { clip-path: inset(0 100% 0 0 round 28px); }
  to   { clip-path: inset(0 0 0 0 round 28px); }
`;

const lineReveal = keyframes`
  from { transform: translateY(105%); }
  to   { transform: translateY(0); }
`;

const ringsIn = keyframes`
  from { opacity: 0; transform: scale(0.94); }
  to   { opacity: 1; transform: scale(1); }
`;

const cardIn = keyframes`
  from { opacity: 0; transform: translateY(24px) scale(0.98); }
  to   { opacity: 1; transform: translateY(0) scale(1); }
`;

const coverIn = keyframes`
  from { clip-path: circle(0px at var(--x) var(--y)); }
  to   { clip-path: circle(150vmax at var(--x) var(--y)); }
`;

const REDUCED = "@media (prefers-reduced-motion: reduce)";

/** Entrada com fade + leve subida; so fade pra quem reduz movimento. */
function enter(delayMs: number, durationMs = 320, frames = riseIn) {
  return {
    animation: `${frames} ${durationMs}ms ${EASE_OUT} ${delayMs}ms both`,
    [REDUCED]: { animation: `${fadeIn} 150ms ease ${Math.min(delayMs, 150)}ms both` },
  };
}

/** Uma linha do titulo subindo por tras de uma mascara. */
function HeadlineLine({ children, delay }: { children: ReactNode; delay: number }) {
  return (
    <Box component="span" sx={{ display: "block", overflow: "hidden", pb: "0.1em", mb: "-0.1em" }}>
      <Box
        component="span"
        sx={{
          display: "block",
          animation: `${lineReveal} 760ms ${EASE_OUT} ${delay}ms both`,
          [REDUCED]: { animation: `${fadeIn} 150ms ease both` },
        }}
      >
        {children}
      </Box>
    </Box>
  );
}

/** Logo numa placa bege (as letras do logo sao pretas - nao aparecem em fundo escuro). */
function LogoPlate({ height, sx }: { height: number; sx?: object }) {
  return (
    <Box
      sx={{
        display: "inline-flex",
        px: 1.75,
        py: 1,
        borderRadius: "16px",
        backgroundColor: SAND.plate,
        boxShadow: `inset 0 1px 0 rgba(255,255,255,0.9), 0 1px 2px rgba(${SAND.ink},0.12), 0 10px 24px -12px rgba(${SAND.ink},0.45)`,
        ...sx,
      }}
    >
      <Box component="img" src={logo} alt="Giardelli Vet - Clínica de Equinos" sx={{ height, width: "auto", display: "block" }} />
    </Box>
  );
}

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const theme = useTheme();
  const isDark = theme.palette.mode === "dark";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [triedSubmit, setTriedSubmit] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);
  // Ponto de onde sai o circulo da transicao de saida (centro do botao).
  const [leaving, setLeaving] = useState<{ x: number; y: number } | null>(null);

  const ctaRef = useRef<HTMLButtonElement>(null);
  const navigateTimer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(navigateTimer.current), []);

  const emailMissing = triedSubmit && !email.trim();
  const passwordMissing = triedSubmit && !password.trim();

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (submitting || leaving) return;
    setError("");
    setTriedSubmit(true);

    // Campo vazio: o aviso aparece no proprio campo (helperText) - o Alert
    // fica reservado pra resposta do servidor (senha errada, sem conexao...).
    if (!email.trim() || !password.trim()) {
      return;
    }

    setSubmitting(true);

    try {
      await login(email.trim(), password);

      const rect = ctaRef.current?.getBoundingClientRect();
      setLeaving({
        x: rect ? rect.left + rect.width / 2 : window.innerWidth / 2,
        y: rect ? rect.top + rect.height / 2 : window.innerHeight / 2,
      });

      const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      navigateTimer.current = window.setTimeout(() => navigate("/dashboard"), reduceMotion ? 160 : 720);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível fazer login.");
      setSubmitting(false);
    }
  };

  const handlePasswordKey = (event: KeyboardEvent<HTMLDivElement>) => {
    setCapsLockOn(event.getModifierState?.("CapsLock") ?? false);
  };

  const year = new Date().getFullYear();
  const ink = isDark ? "0, 0, 0" : SAND.ink;
  const paper = isDark ? theme.palette.background.paper : SAND.paper;

  return (
    <Box
      component="main"
      sx={{
        position: "relative",
        minHeight: "100dvh",
        display: "grid",
        gridTemplateColumns: { xs: "1fr", md: "minmax(0, 1.08fr) minmax(0, 1fr)" },
        p: { xs: 0, md: 1.5 },
        gap: { md: 1.5 },
        backgroundColor: isDark ? "background.default" : SAND.page,
        backgroundImage: isDark
          ? `radial-gradient(55% 50% at 88% 8%, ${alpha(theme.palette.primary.main, 0.12)} 0%, transparent 70%)`
          : `radial-gradient(55% 50% at 90% 6%, rgba(110, 137, 107, 0.18) 0%, transparent 70%),
             radial-gradient(60% 55% at 70% 100%, rgba(196, 160, 107, 0.22) 0%, transparent 70%)`,

        // Granulado sobre o fundo bege - textura de papel, tira o "chapado".
        "&::before": {
          content: '""',
          position: "absolute",
          inset: 0,
          backgroundImage: GRAIN,
          opacity: isDark ? 0.04 : 0.07,
          mixBlendMode: "multiply",
          pointerEvents: "none",
        },
      }}
    >
      {/* ==================== Painel da marca (desktop) ==================== */}
      <Box
        component="section"
        aria-label="Giardelli Vet - Clínica de Equinos"
        sx={{
          display: { xs: "none", md: "flex" },
          position: "relative",
          overflow: "hidden",
          flexDirection: "column",
          justifyContent: "space-between",
          borderRadius: "28px",
          p: { md: 6, lg: 8 },
          color: BRAND.cream,
          background: `
            radial-gradient(130% 100% at 45% 35%, transparent 55%, rgba(5, 12, 7, 0.38) 100%),
            radial-gradient(110% 75% at 0% 0%, ${BRAND.sage} 0%, transparent 58%),
            radial-gradient(85% 65% at 100% 100%, ${BRAND.goldGlow} 0%, transparent 62%),
            linear-gradient(160deg, ${BRAND.base} 0%, ${BRAND.deep} 100%)
          `,
          boxShadow: `
            inset 0 1px 0 rgba(255,255,255,0.08),
            inset 0 0 0 1px rgba(255,255,255,0.04),
            0 2px 4px rgba(${ink}, 0.10),
            0 24px 48px -24px rgba(20, 38, 26, 0.55),
            0 60px 100px -50px rgba(20, 38, 26, 0.6)
          `,
          animation: `${panelWipe} 820ms ${EASE_DRAWER} both`,
          [REDUCED]: { animation: `${fadeIn} 200ms ease both` },

          "&::after": {
            content: '""',
            position: "absolute",
            inset: 0,
            backgroundImage: GRAIN,
            opacity: 0.09,
            mixBlendMode: "overlay",
            pointerEvents: "none",
          },
        }}
      >
        {/* Aneis concentricos decorativos (lembram a pista/picadeiro) */}
        <Box
          component="svg"
          viewBox="0 0 600 600"
          aria-hidden
          sx={{
            position: "absolute",
            right: { md: -220, lg: -180 },
            bottom: { md: -220, lg: -200 },
            width: 620,
            height: 620,
            pointerEvents: "none",
            transformOrigin: "center",
            ...enter(500, 1100, ringsIn),
          }}
        >
          {[290, 240, 190, 140, 90].map((r, i) => (
            <circle
              key={r}
              cx="300"
              cy="300"
              r={r}
              fill="none"
              stroke={i === 2 ? BRAND.gold : BRAND.cream}
              strokeOpacity={i === 2 ? 0.28 : 0.08}
              strokeWidth="1"
            />
          ))}
        </Box>

        {/* Logo no canto superior */}
        <Box sx={{ position: "relative", zIndex: 1, ...enter(380, 500) }}>
          <LogoPlate height={80} />
        </Box>

        {/* Mensagem principal */}
        <Box sx={{ position: "relative", zIndex: 1, maxWidth: 540 }}>
          <Box
            sx={{
              display: "inline-flex",
              alignItems: "center",
              gap: 1,
              px: 1.5,
              py: 0.5,
              mb: 3,
              borderRadius: 999,
              fontSize: 12,
              fontWeight: 600,
              letterSpacing: "0.04em",
              color: BRAND.cream,
              backgroundColor: "rgba(243, 241, 234, 0.08)",
              boxShadow: `inset 0 0 0 1px ${BRAND.hairline}`,
              ...enter(460, 500),
            }}
          >
            <Box sx={{ width: 6, height: 6, borderRadius: "50%", backgroundColor: BRAND.gold }} />
            Sistema interno da clínica
          </Box>

          <Typography
            component="h1"
            sx={{
              fontFamily: SERIF,
              fontWeight: 400,
              fontSize: { md: 52, lg: 64 },
              lineHeight: 1.02,
              letterSpacing: "-0.02em",
              color: BRAND.cream,
              textShadow: "0 2px 24px rgba(0,0,0,0.25)",
            }}
          >
            <HeadlineLine delay={520}>Cada cavalo,</HeadlineLine>
            <HeadlineLine delay={600}>cada visita,</HeadlineLine>
            <HeadlineLine delay={680}>
              <Box component="em" sx={{ fontStyle: "italic", color: BRAND.gold }}>
                num lugar só.
              </Box>
            </HeadlineLine>
          </Typography>

          <Typography
            sx={{
              mt: 3,
              maxWidth: 440,
              fontSize: 16,
              lineHeight: 1.6,
              color: BRAND.creamMuted,
              textWrap: "pretty",
              ...enter(820, 600),
            }}
          >
            Atendimentos, receitas, exames de compra e cobranças da Giardelli Vet, organizados para a rotina no
            campo e no escritório.
          </Typography>
        </Box>

        <Typography sx={{ position: "relative", zIndex: 1, fontSize: 12, color: BRAND.creamMuted, ...enter(900, 500) }}>
          © {year} Giardelli Vet · Clínica de Equinos
        </Typography>
      </Box>

      {/* ==================== Formulario ==================== */}
      <Box
        component="section"
        aria-label="Entrar"
        sx={{
          position: "relative",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          px: { xs: 2, sm: 4 },
          pt: { xs: 12, md: 6 },
          pb: { xs: 5, md: 6 },
        }}
      >
        {/* Celular: sem painel da marca, o logo vai pro canto superior da tela */}
        <Box sx={{ display: { xs: "block", md: "none" }, position: "absolute", top: 16, left: 16, ...enter(0) }}>
          <LogoPlate height={48} />
        </Box>

        <Box sx={{ position: "relative", width: "100%", maxWidth: 420 }}>
          <Box sx={{ mb: 3.5, ...enter(260) }}>
            <Typography
              component="h2"
              sx={{ fontSize: { xs: 28, sm: 32 }, fontWeight: 700, letterSpacing: "-0.02em", lineHeight: 1.15 }}
            >
              Entrar na sua conta
            </Typography>
            <Typography sx={{ mt: 1, color: "text.secondary", fontSize: 15 }}>
              Use o e-mail e a senha cadastrados pela clínica.
            </Typography>
          </Box>

          <Box sx={{ position: "relative", ...enter(340, 560, cardIn) }}>
            {/* Placa de tras - da o efeito de pilha (profundidade) */}
            <Box
              aria-hidden
              sx={{
                position: "absolute",
                left: "6%",
                right: "6%",
                bottom: -14,
                height: "60%",
                borderRadius: "24px",
                backgroundColor: isDark ? alpha(theme.palette.text.primary, 0.04) : "rgba(120, 92, 52, 0.08)",
                boxShadow: `0 18px 40px -24px rgba(${ink}, 0.35)`,
              }}
            />

            {/* Double-bezel: bandeja externa + placa interna */}
            <Box
              sx={{
                position: "relative",
                p: 0.75,
                borderRadius: "24px",
                backgroundColor: isDark ? alpha(theme.palette.text.primary, 0.05) : "rgba(120, 92, 52, 0.07)",
                boxShadow: `
                  inset 0 0 0 1px ${isDark ? alpha(theme.palette.text.primary, 0.06) : "rgba(120, 92, 52, 0.10)"},
                  0 1px 2px rgba(${ink}, 0.06),
                  0 12px 28px -14px rgba(${ink}, ${isDark ? 0.5 : 0.22}),
                  0 40px 70px -36px rgba(${ink}, ${isDark ? 0.7 : 0.35})
                `,
              }}
            >
              <Box
                component="form"
                noValidate
                onSubmit={handleSubmit}
                sx={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 2,
                  p: { xs: 2.5, sm: 3.5 },
                  borderRadius: "18px",
                  backgroundColor: paper,
                  boxShadow: isDark
                    ? "inset 0 1px 0 rgba(255,255,255,0.05)"
                    : `inset 0 1px 0 rgba(255,255,255,0.95), inset 0 -1px 0 rgba(${SAND.ink},0.06)`,
                }}
              >
                <TextField
                  fullWidth
                  autoFocus
                  type="email"
                  label="E-mail"
                  autoComplete="username"
                  inputMode="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  disabled={submitting}
                  error={emailMissing}
                  helperText={emailMissing ? "Informe o e-mail." : undefined}
                  slotProps={{
                    input: {
                      startAdornment: (
                        <InputAdornment position="start">
                          <MailOutlineRounded fontSize="small" sx={{ color: "text.secondary" }} />
                        </InputAdornment>
                      ),
                    },
                  }}
                  sx={enter(460)}
                />

                <TextField
                  fullWidth
                  type={showPassword ? "text" : "password"}
                  label="Senha"
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  onKeyUp={handlePasswordKey}
                  onKeyDown={handlePasswordKey}
                  onBlur={() => setCapsLockOn(false)}
                  disabled={submitting}
                  error={passwordMissing}
                  helperText={passwordMissing ? "Informe a senha." : capsLockOn ? "Caps Lock está ativado." : undefined}
                  slotProps={{
                    input: {
                      startAdornment: (
                        <InputAdornment position="start">
                          <LockOutlineRounded fontSize="small" sx={{ color: "text.secondary" }} />
                        </InputAdornment>
                      ),
                      endAdornment: (
                        <InputAdornment position="end">
                          <IconButton
                            aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                            onClick={() => setShowPassword((current) => !current)}
                            edge="end"
                            size="small"
                          >
                            {showPassword ? <VisibilityOffOutlined fontSize="small" /> : <VisibilityOutlined fontSize="small" />}
                          </IconButton>
                        </InputAdornment>
                      ),
                    },
                  }}
                  sx={enter(520)}
                />

                {error && (
                  <Alert
                    key={error}
                    severity="error"
                    role="alert"
                    sx={{
                      borderRadius: "14px",
                      animation: `${riseIn} 200ms ${EASE_OUT} both`,
                      [REDUCED]: { animation: `${fadeIn} 150ms ease both` },
                    }}
                  >
                    {error}
                  </Alert>
                )}

                {/* CTA "button-in-button": a seta numa bolinha propria */}
                <Button
                  ref={ctaRef}
                  type="submit"
                  fullWidth
                  size="large"
                  variant="contained"
                  disabled={submitting}
                  startIcon={<Box component="span" sx={{ width: 32 }} aria-hidden />}
                  endIcon={
                    <Box
                      component="span"
                      className="login-cta-icon"
                      sx={{
                        width: 32,
                        height: 32,
                        borderRadius: "50%",
                        display: "grid",
                        placeItems: "center",
                        backgroundColor: "rgba(255, 255, 255, 0.18)",
                        transition: `transform ${DURATION.hoverColor}ms ${EASE_STANDARD}`,
                      }}
                    >
                      {submitting ? (
                        <CircularProgress size={16} color="inherit" thickness={5} />
                      ) : (
                        <ArrowForwardRounded sx={{ fontSize: 18 }} />
                      )}
                    </Box>
                  }
                  sx={{
                    mt: 1,
                    minHeight: 54,
                    pl: 1,
                    pr: 1,
                    justifyContent: "space-between",
                    fontWeight: 700,
                    fontSize: 16,
                    "& .MuiButton-startIcon, & .MuiButton-endIcon": { m: 0 },
                    "@media (hover: hover) and (pointer: fine)": {
                      "&:hover .login-cta-icon": { transform: "translateX(3px)" },
                    },
                    ...enter(580),
                  }}
                >
                  {submitting ? "Entrando…" : "Entrar"}
                </Button>

                {/* Esqueceu a senha - dentro do formulario */}
                <Box
                  sx={{
                    mt: 0.5,
                    pt: 2,
                    borderTop: `1px dashed ${isDark ? alpha(theme.palette.text.primary, 0.12) : `rgba(${SAND.ink}, 0.16)`}`,
                    textAlign: "center",
                    ...enter(640),
                  }}
                >
                  <Typography sx={{ fontSize: 13.5, color: "text.secondary", lineHeight: 1.5 }}>
                    Esqueceu a senha?
                    <Box component="span" sx={{ display: "block", color: "text.primary", fontWeight: 600 }}>
                      Fale com o administrador da clínica.
                    </Box>
                  </Typography>
                </Box>
              </Box>
            </Box>
          </Box>

          <Typography
            sx={{
              display: { xs: "block", md: "none" },
              mt: 6,
              fontSize: 12,
              color: "text.secondary",
              textAlign: "center",
            }}
          >
            © {year} Giardelli Vet · Clínica de Equinos
          </Typography>
        </Box>
      </Box>

      {/* ==================== Transicao de saida (login ok) ==================== */}
      {leaving && (
        <Box
          aria-hidden
          style={{ "--x": `${leaving.x}px`, "--y": `${leaving.y}px` } as CSSProperties}
          sx={{
            position: "fixed",
            inset: 0,
            zIndex: theme.zIndex.modal + 1,
            display: "grid",
            placeItems: "center",
            background: `
              radial-gradient(110% 75% at 0% 0%, ${BRAND.sage} 0%, transparent 58%),
              radial-gradient(85% 65% at 100% 100%, ${BRAND.goldGlow} 0%, transparent 62%),
              linear-gradient(160deg, ${BRAND.base} 0%, ${BRAND.deep} 100%)
            `,
            animation: `${coverIn} 620ms ${EASE_OUT} both`,
            [REDUCED]: { animation: `${fadeIn} 150ms ease both` },
          }}
        >
          <Box sx={{ ...enter(220, 420, cardIn) }}>
            <LogoPlate height={96} />
          </Box>
        </Box>
      )}
    </Box>
  );
}
