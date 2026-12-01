import {
  Alert,
  AlertTitle,
  Box,
  Button,
  ButtonBase,
  Card,
  CardContent,
  Chip,
  Stack,
  Typography,
} from "@mui/material";

import AddIcon from "@mui/icons-material/Add";
import EventNoteOutlinedIcon from "@mui/icons-material/EventNoteOutlined";
import PlayCircleOutlineIcon from "@mui/icons-material/PlayCircleOutlined";
import PeopleOutlinedIcon from "@mui/icons-material/PeopleOutlined";
import ReceiptLongOutlinedIcon from "@mui/icons-material/ReceiptLongOutlined";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import PersonAddAltOutlinedIcon from "@mui/icons-material/PersonAddAltOutlined";
import ScienceOutlinedIcon from "@mui/icons-material/ScienceOutlined";
import InventoryOutlinedIcon from "@mui/icons-material/Inventory2Outlined";
import AccountBalanceOutlinedIcon from "@mui/icons-material/AccountBalanceOutlined";
import AssessmentOutlinedIcon from "@mui/icons-material/AssessmentOutlined";

import { useMemo, type ComponentType } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../../hooks/useAuth";

import { useVisitsQuery } from "../../../hooks/api/useVisits";
import { useClientsQuery } from "../../../hooks/api/useClients";
import { usePrescriptionsQuery } from "../../../hooks/api/usePrescriptions";
import { usePendingAttendanceServicesQuery } from "../../../hooks/api/useVisitAttendance";
import { getVisitStatusColor, getVisitStatusLabel, todayIso } from "../../../utils/format";

type Tone = "primary" | "secondary" | "success" | "warning";

const MONTHS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

function StatTile({
  label,
  value,
  hint,
  Icon,
  tone,
  onClick,
}: {
  label: string;
  value: number;
  hint: string;
  Icon: ComponentType<{ fontSize?: "small" | "medium" }>;
  tone: Tone;
  onClick?: () => void;
}) {
  return (
    <Card
      onClick={onClick}
      sx={{
        cursor: onClick ? "pointer" : "default",
        "@media (hover: hover) and (pointer: fine)": onClick
          ? { "&:hover": { borderColor: `${tone}.main` } }
          : {},
      }}
    >
      <CardContent>
        <Stack direction="row" sx={{ alignItems: "flex-start", justifyContent: "space-between" }}>
          <Box>
            <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>
              {label}
            </Typography>
            <Typography sx={{ fontSize: { xs: "1.6rem", sm: "1.9rem" }, fontWeight: 700, letterSpacing: "-0.03em", lineHeight: 1.15, mt: 0.5 }}>
              {value}
            </Typography>
          </Box>

          <Box
            sx={(theme) => ({
              width: 38,
              height: 38,
              borderRadius: "10px",
              display: "grid",
              placeItems: "center",
              color: theme.palette[tone].main,
              backgroundColor:
                theme.palette.mode === "dark" ? "rgba(255,255,255,0.06)" : `${theme.palette[tone].main}14`,
            })}
          >
            <Icon fontSize="small" />
          </Box>
        </Stack>

        <Typography variant="caption" color="text.secondary" sx={{ display: { xs: "none", sm: "block" }, mt: 1 }}>
          {hint}
        </Typography>
      </CardContent>
    </Card>
  );
}

function ShortcutRow({
  label,
  description,
  Icon,
  onClick,
}: {
  label: string;
  description: string;
  Icon: ComponentType<{ fontSize?: "small" | "medium" }>;
  onClick: () => void;
}) {
  return (
    <ButtonBase
      onClick={onClick}
      sx={{
        width: "100%",
        display: "flex",
        alignItems: "center",
        gap: 1.5,
        p: 1.25,
        borderRadius: "10px",
        textAlign: "left",
        transition: "background-color 180ms ease",
        "@media (hover: hover) and (pointer: fine)": { "&:hover": { backgroundColor: "action.hover" } },
      }}
    >
      <Box
        sx={{
          width: 34,
          height: 34,
          borderRadius: "9px",
          display: "grid",
          placeItems: "center",
          border: "1px solid",
          borderColor: "divider",
          color: "primary.main",
          flexShrink: 0,
        }}
      >
        <Icon fontSize="small" />
      </Box>

      <Box sx={{ minWidth: 0, flex: 1 }}>
        <Typography sx={{ fontSize: "0.9rem", fontWeight: 600 }}>{label}</Typography>
        <Typography variant="caption" color="text.secondary" noWrap sx={{ display: "block" }}>
          {description}
        </Typography>
      </Box>

      <ChevronRightIcon fontSize="small" sx={{ color: "text.disabled" }} />
    </ButtonBase>
  );
}

export default function Dashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const isAdmin = user?.role === "ADMIN";
  const today = todayIso();

  const { data: visits = [] } = useVisitsQuery();
  const { data: clients = [] } = useClientsQuery();
  const { data: prescriptions = [] } = usePrescriptionsQuery();
  // So busca pendências quando é admin - a rota é admin-only no servidor.
  const { data: pendingServices = [] } = usePendingAttendanceServicesQuery(isAdmin);

  const visitsToday = useMemo(() => visits.filter((visit) => visit.date === today), [today, visits]);
  const openVisits = useMemo(() => visits.filter((visit) => visit.status === "ABERTA"), [visits]);
  const activeClients = useMemo(() => clients.filter((client) => client.status === "ATIVO"), [clients]);
  const activePrescriptions = useMemo(
    () => prescriptions.filter((prescription) => prescription.status === "ATIVA"),
    [prescriptions],
  );

  const upcomingVisits = useMemo(() => {
    return visits
      .filter((visit) => visit.status === "AGENDADA" || visit.status === "ABERTA")
      .sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`))
      .slice(0, 6);
  }, [visits]);

  return (
    <Box>
      {/* Cabeçalho */}
      <Box
        sx={{
          mb: 3.5,
          display: "flex",
          justifyContent: "space-between",
          alignItems: { xs: "flex-start", md: "flex-end" },
          flexDirection: { xs: "column", md: "row" },
          gap: 2,
        }}
      >
        {/* Data e saudacao ficam no cabecalho fixo (TopBar). */}
        <Box>
          <Typography variant="h4">Resumo do dia</Typography>
          <Typography color="text.secondary" sx={{ mt: 0.5 }}>
            Agenda, atendimentos em andamento e atalhos.
          </Typography>
        </Box>

        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => navigate("/visits/new")}
          sx={{ width: { xs: "100%", sm: "auto" } }}
        >
          Nova visita
        </Button>
      </Box>

      {/* Aviso de valores pendentes - só admin, e só quando existe algo pendente */}
      {isAdmin && pendingServices.length > 0 && (
        <Alert
          severity="warning"
          variant="outlined"
          action={
            <Button color="warning" variant="contained" size="small" onClick={() => navigate("/admin/financial")}>
              Preencher agora
            </Button>
          }
          sx={{ mb: 3, alignItems: "center", borderRadius: "12px" }}
        >
          <AlertTitle sx={{ fontWeight: 700 }}>
            {pendingServices.length === 1
              ? "1 atendimento aguardando valor"
              : `${pendingServices.length} atendimentos aguardando valor`}
          </AlertTitle>
          Veterinários lançaram serviços sem valor. Preencha em Financeiro para gerar a cobrança.
        </Alert>
      )}

      {/* Indicadores */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr 1fr", lg: "repeat(4, minmax(0, 1fr))" },
          gap: 2,
          mb: 3,
        }}
      >
        <StatTile
          label="Visitas hoje"
          value={visitsToday.length}
          hint={visitsToday.length === 1 ? "1 atendimento na agenda" : `${visitsToday.length} atendimentos na agenda`}
          Icon={EventNoteOutlinedIcon}
          tone="primary"
          onClick={() => navigate("/visits")}
        />
        <StatTile
          label="Em atendimento"
          value={openVisits.length}
          hint="Visitas abertas agora"
          Icon={PlayCircleOutlineIcon}
          tone="warning"
          onClick={() => navigate("/visits")}
        />
        <StatTile
          label="Clientes ativos"
          value={activeClients.length}
          hint={`${clients.length} cadastrados no total`}
          Icon={PeopleOutlinedIcon}
          tone="secondary"
          onClick={() => navigate("/clients")}
        />
        <StatTile
          label="Receitas ativas"
          value={activePrescriptions.length}
          hint={`${prescriptions.length} emitidas no total`}
          Icon={ReceiptLongOutlinedIcon}
          tone="success"
          onClick={() => navigate("/prescriptions")}
        />
      </Box>

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", lg: "minmax(0, 1fr) 340px" },
          gap: 2,
          alignItems: "start",
        }}
      >
        {/* Próximas visitas */}
        <Card>
          <CardContent sx={{ p: 0, "&:last-child": { pb: 0 } }}>
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                px: 2.5,
                py: 2,
                borderBottom: "1px solid",
                borderColor: "divider",
              }}
            >
              <Box>
                <Typography variant="h6">Agenda</Typography>
                <Typography variant="body2" color="text.secondary">
                  Próximas visitas e atendimentos em andamento
                </Typography>
              </Box>

              <Button size="small" endIcon={<ArrowForwardIcon />} onClick={() => navigate("/visits")}>
                Ver todas
              </Button>
            </Box>

            {upcomingVisits.map((visit, index) => {
              const client = clients.find((c) => c.id === visit.clientId);
              const [, month, day] = visit.date.split("-");
              const isToday = visit.date === today;

              return (
                <ButtonBase
                  key={visit.id}
                  onClick={() => navigate(`/visits/${visit.id}`)}
                  sx={{
                    width: "100%",
                    display: "flex",
                    alignItems: "center",
                    gap: 2,
                    px: 2.5,
                    py: 1.75,
                    textAlign: "left",
                    borderTop: index === 0 ? "none" : "1px solid",
                    borderColor: "divider",
                    transition: "background-color 180ms ease",
                    "@media (hover: hover) and (pointer: fine)": { "&:hover": { backgroundColor: "action.hover" } },
                  }}
                >
                  {/* Data */}
                  <Box
                    sx={{
                      width: 48,
                      flexShrink: 0,
                      textAlign: "center",
                      borderRadius: "10px",
                      py: 0.75,
                      border: "1px solid",
                      borderColor: isToday ? "primary.main" : "divider",
                      color: isToday ? "primary.main" : "text.primary",
                    }}
                  >
                    <Typography sx={{ fontSize: "1.1rem", fontWeight: 700, lineHeight: 1 }}>{day}</Typography>
                    <Typography sx={{ fontSize: "0.68rem", fontWeight: 600, textTransform: "uppercase", mt: 0.25 }}>
                      {MONTHS[Number(month) - 1] ?? ""}
                    </Typography>
                  </Box>

                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography noWrap sx={{ fontWeight: 600 }}>
                      {client?.name ?? "Cliente não encontrado"}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" noWrap>
                      {visit.time ? `${visit.time} • ` : ""}
                      {visit.animalIds.length} {visit.animalIds.length === 1 ? "animal" : "animais"}
                      {visit.type ? ` • ${visit.type}` : ""}
                    </Typography>
                    {/* No celular o status vai pra baixo do nome, sem espremer o titulo. */}
                    <Typography
                      variant="caption"
                      sx={{ display: { xs: "block", sm: "none" }, fontWeight: 600, color: getVisitStatusColor(visit.status) === "default" ? "text.secondary" : `${getVisitStatusColor(visit.status)}.main` }}
                    >
                      {getVisitStatusLabel(visit.status)}
                    </Typography>
                  </Box>

                  <Chip
                    label={getVisitStatusLabel(visit.status)}
                    color={getVisitStatusColor(visit.status)}
                    size="small"
                    variant="outlined"
                    sx={{ display: { xs: "none", sm: "inline-flex" } }}
                  />

                  <ChevronRightIcon fontSize="small" sx={{ color: "text.disabled" }} />
                </ButtonBase>
              );
            })}

            {upcomingVisits.length === 0 && (
              <Box sx={{ px: 2.5, py: 5, textAlign: "center" }}>
                <EventNoteOutlinedIcon sx={{ color: "text.disabled", mb: 1 }} />
                <Typography sx={{ fontWeight: 600 }}>Nenhuma visita em aberto</Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                  As próximas visitas aparecem aqui.
                </Typography>
                <Button variant="outlined" startIcon={<AddIcon />} onClick={() => navigate("/visits/new")}>
                  Nova visita
                </Button>
              </Box>
            )}
          </CardContent>
        </Card>

        {/* Coluna lateral: atalhos */}
        <Stack spacing={2}>
          <Card>
            <CardContent sx={{ p: 1.5, "&:last-child": { pb: 1.5 } }}>
              <Typography variant="h6" sx={{ px: 1, pt: 0.5, pb: 1 }}>
                Atalhos
              </Typography>
              <ShortcutRow
                label="Novo cliente"
                description="Cadastrar proprietário ou haras"
                Icon={PersonAddAltOutlinedIcon}
                onClick={() => navigate("/clients/new")}
              />
              <ShortcutRow
                label="Nova receita"
                description="Emitir receituário"
                Icon={ReceiptLongOutlinedIcon}
                onClick={() => navigate("/prescriptions/new")}
              />
              <ShortcutRow
                label="Exame de compra"
                description="Novo laudo de pré-compra"
                Icon={ScienceOutlinedIcon}
                onClick={() => navigate("/purchase-exams/new")}
              />
            </CardContent>
          </Card>

          {isAdmin && (
            <Card>
              <CardContent sx={{ p: 1.5, "&:last-child": { pb: 1.5 } }}>
                <Typography variant="h6" sx={{ px: 1, pt: 0.5, pb: 1 }}>
                  Administração
                </Typography>
                <ShortcutRow
                  label="Financeiro"
                  description="Lançamentos, cobranças e pagamentos"
                  Icon={AccountBalanceOutlinedIcon}
                  onClick={() => navigate("/admin/financial")}
                />
                <ShortcutRow
                  label="Estoque"
                  description="Insumos e compras"
                  Icon={InventoryOutlinedIcon}
                  onClick={() => navigate("/admin/inventory")}
                />
                <ShortcutRow
                  label="Relatórios"
                  description="Extrato por período e cliente"
                  Icon={AssessmentOutlinedIcon}
                  onClick={() => navigate("/admin/reports")}
                />
              </CardContent>
            </Card>
          )}
        </Stack>
      </Box>
    </Box>
  );
}
