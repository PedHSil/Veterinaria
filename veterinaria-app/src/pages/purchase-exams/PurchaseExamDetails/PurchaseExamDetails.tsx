import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  Link,
  Stack,
  Typography,
} from "@mui/material";

import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import SearchOffIcon from "@mui/icons-material/SearchOff";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import CancelIcon from "@mui/icons-material/Cancel";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import DownloadIcon from "@mui/icons-material/Download";

import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import type { PurchaseExam, PurchaseExamResult } from "../../../types/purchaseExam";
import {
  FLEXION_LIMBS,
  flexionKey,
  RADIOGRAPH_AXIAL_REGIONS,
  RADIOGRAPH_LIMB_GROUPS,
  RADIOGRAPH_SIDES,
  radiographLimbKey,
} from "../../../constants/purchaseExamTemplate";
import {
  useDeletePurchaseExamMutation,
  usePurchaseExamQuery,
  useUpdatePurchaseExamMutation,
} from "../../../hooks/api/usePurchaseExams";
import { useAnimalQuery } from "../../../hooks/api/useAnimals";
import { useClientsQuery } from "../../../hooks/api/useClients";
import {
  formatCurrency,
  formatDateBR,
  formatSpecies,
  getPurchaseExamResultColor,
  getPurchaseExamResultLabel,
} from "../../../utils/format";
import ConfirmDialog from "../../../components/common/ConfirmDialog";
import { api } from "../../../lib/api";
import { useAuth } from "../../../hooks/useAuth";

/** Linha "Rótulo: valor" - não renderiza nada quando o valor está vazio. */
function Field({ label, value }: { label: string; value?: string | null }) {
  if (!value) return null;
  return (
    <Typography color="text.secondary">
      <strong>{label}:</strong> {value}
    </Typography>
  );
}

export default function PurchaseExamDetails() {
  const navigate = useNavigate();
  const { id } = useParams();

  const { data: exam, isLoading } = usePurchaseExamQuery(id);

  if (isLoading) {
    return (
      <Box sx={{ width: "100%", pb: 4 }}>
        <Typography color="text.secondary">Carregando exame...</Typography>
      </Box>
    );
  }

  if (!exam) {
    return (
      <Box sx={{ width: "100%", pb: 4 }}>
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate("/purchase-exams")} sx={{ mb: 2 }}>
          Voltar para exames
        </Button>

        <Card>
          <CardContent>
            <Stack spacing={1.5} sx={{ alignItems: "center", py: 4 }}>
              <SearchOffIcon sx={{ fontSize: 48, color: "text.secondary" }} />

              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                Exame não encontrado
              </Typography>

              <Typography color="text.secondary" sx={{ textAlign: "center" }}>
                O exame que você está tentando acessar não existe ou foi removido.
              </Typography>
            </Stack>
          </CardContent>
        </Card>
      </Box>
    );
  }

  return <PurchaseExamDetailsContent key={exam.id} exam={exam} />;
}

function PurchaseExamDetailsContent({ exam }: { exam: PurchaseExam }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN";

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [pdfError, setPdfError] = useState(false);

  const deletePurchaseExam = useDeletePurchaseExamMutation();
  const updatePurchaseExam = useUpdatePurchaseExamMutation();

  const { data: animal } = useAnimalQuery(exam.animalId ?? undefined);
  const { data: clients = [] } = useClientsQuery();
  const owners = animal ? clients.filter((client) => animal.ownerIds.includes(client.id)) : [];

  const result = exam.result;

  const handleDownloadPdf = async () => {
    setPdfError(false);
    setDownloadingPdf(true);

    try {
      const blob = await api.getBlob(`/purchase-exams/${exam.id}/pdf`);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `exame-compra-${exam.id}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch {
      setPdfError(true);
    } finally {
      setDownloadingPdf(false);
    }
  };

  const setExamResult = async (value: PurchaseExamResult) => {
    try {
      await updatePurchaseExam.mutateAsync({ id: exam.id, input: { result: value } });
    } catch {
      // Mensagem exibida abaixo dos botoes (updatePurchaseExam.isError).
      return;
    }
    handleDownloadPdf();
  };

  const handleDelete = async () => {
    await deletePurchaseExam.mutateAsync(exam.id);
    navigate("/purchase-exams");
  };

  return (
    <Box sx={{ width: "100%", pb: 4 }}>
      <Button startIcon={<ArrowBackIcon />} onClick={() => navigate("/purchase-exams")} sx={{ mb: 2 }}>
        Voltar para exames
      </Button>

      <Card sx={{ mb: 2 }}>
        <CardContent>
          <Box
            sx={{
              display: "flex",
              flexDirection: { xs: "column", sm: "row" },
              justifyContent: "space-between",
              alignItems: { xs: "flex-start", sm: "center" },
              gap: 2,
            }}
          >
            <Box>
              <Typography variant="h4" sx={{ fontWeight: 700 }}>
                Exame de Compra #{exam.id}
              </Typography>

              <Typography color="text.secondary">
                {formatDateBR(exam.date)} • {exam.veterinarian}
              </Typography>
            </Box>

            <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexWrap: "wrap" }}>
              <Chip label={getPurchaseExamResultLabel(result)} color={getPurchaseExamResultColor(result)} />

              {result === "PENDENTE" && (
                <Button
                  variant="outlined"
                  size="small"
                  startIcon={<EditIcon />}
                  onClick={() => navigate(`/purchase-exams/${exam.id}/edit`)}
                >
                  Editar
                </Button>
              )}

              <Button
                variant="outlined"
                size="small"
                startIcon={<DownloadIcon />}
                onClick={handleDownloadPdf}
                disabled={downloadingPdf}
              >
                {downloadingPdf ? "Gerando PDF..." : "Baixar PDF"}
              </Button>

              {isAdmin && (
                <Button
                  variant="outlined"
                  size="small"
                  color="error"
                  startIcon={<DeleteIcon />}
                  onClick={() => setDeleteOpen(true)}
                >
                  Excluir
                </Button>
              )}
            </Stack>
          </Box>
        </CardContent>
      </Card>

      <ConfirmDialog
        open={deleteOpen}
        title="Excluir exame?"
        description="Tem certeza que deseja excluir este exame de compra? Esta ação não pode ser desfeita."
        confirmLabel="Excluir"
        destructive
        onConfirm={handleDelete}
        onCancel={() => setDeleteOpen(false)}
      />

      <Card sx={{ mb: 2 }}>
        <CardContent>
          <Typography variant="h6" sx={{ fontWeight: 700, mb: 1.5 }}>
            Animal examinado
          </Typography>

          {exam.animalId ? (
            <>
              <Typography sx={{ fontWeight: 600 }}>{animal?.name ?? "Animal não encontrado"}</Typography>

              {animal && (
                <Typography color="text.secondary">
                  {animal.identification} • {formatSpecies(animal.species)} • {animal.breed}
                </Typography>
              )}

              {owners.length > 0 && (
                <Typography color="text.secondary" sx={{ mt: 0.5 }}>
                  {owners.length === 1 ? "Proprietário atual: " : "Proprietários atuais: "}
                  {owners.map((owner) => owner.name).join(", ")}
                </Typography>
              )}
            </>
          ) : (
            <>
              <Typography sx={{ fontWeight: 600 }}>{exam.animalName || "Nome não informado"}</Typography>

              <Chip label="Animal não cadastrado na plataforma" size="small" sx={{ mt: 0.5 }} />
            </>
          )}
        </CardContent>
      </Card>

      <Card sx={{ mb: 2 }}>
        <CardContent>
          <Typography variant="h6" sx={{ fontWeight: 700, mb: 1.5 }}>
            Solicitante
          </Typography>

          <Typography sx={{ fontWeight: 600 }}>{exam.requesterName}</Typography>

          <Typography color="text.secondary">{exam.requesterPhone}</Typography>
        </CardContent>
      </Card>

      <Card sx={{ mb: 2 }}>
        <CardContent>
          <Typography variant="h6" sx={{ fontWeight: 700, mb: 1.5 }}>
            Detalhes do exame
          </Typography>

          <Typography color="text.secondary">Tipos: {exam.examTypes.join(", ")}</Typography>

          <Typography color="text.secondary">Valor: {formatCurrency(exam.price)}</Typography>

          {exam.notes && (
            <Typography sx={{ mt: 1 }}>{exam.notes}</Typography>
          )}

          {/* So vira link clicavel se for http(s) - um "javascript:..." salvo
              no campo nao pode virar um link executavel. */}
          {exam.imagesLink && /^https?:\/\//i.test(exam.imagesLink.trim()) && (
            <Typography sx={{ mt: 1 }}>
              Link do Google Drive:{" "}
              <Link href={exam.imagesLink} target="_blank" rel="noopener noreferrer">
                {exam.imagesLink}
              </Link>
            </Typography>
          )}
        </CardContent>
      </Card>

      {exam.checklistSections && exam.checklistSections.length > 0 && (
        <>
          <Card sx={{ mb: 2 }}>
            <CardContent>
              <Typography variant="h6" sx={{ fontWeight: 700, mb: 1.5 }}>
                Identificação (protocolo de exame de compra)
              </Typography>

              <Stack spacing={0.5}>
                <Field label="Local do exame" value={exam.examLocation} />
                <Field label="Proprietário do animal" value={exam.ownerName} />
                <Field label="Nível de treinamento" value={exam.trainingLevel} />
                <Field label="Utilização do propósito" value={exam.purpose} />
                <Field label="Altura" value={exam.height} />
                <Field label="Registro" value={exam.registration} />
                <Field label="Passaporte" value={exam.passport} />
                <Field label="CRMV do veterinário" value={exam.veterinarianCrmv} />
              </Stack>
            </CardContent>
          </Card>

          {exam.checklistSections.map((section, sectionIndex) => (
            <Card key={sectionIndex} sx={{ mb: 2 }}>
              <CardContent>
                <Typography variant="h6" sx={{ fontWeight: 700, mb: 1.5 }}>
                  {section.title}
                </Typography>

                <Stack spacing={1.5}>
                  {section.groups.map((group, groupIndex) => (
                    <Box key={groupIndex}>
                      {group.group && (
                        <Typography sx={{ fontWeight: 600, mb: 0.5 }}>{group.group}</Typography>
                      )}

                      <Stack spacing={0.25}>
                        {group.rows.map((row, rowIndex) => (
                          <Typography key={rowIndex} color="text.secondary">
                            {row.label}:{" "}
                            <Chip
                              label={row.normal ? "Normal" : "Anormal"}
                              size="small"
                              color={row.normal ? "success" : "warning"}
                              sx={{ height: 20 }}
                            />
                            {row.note ? ` — ${row.note}` : ""}
                          </Typography>
                        ))}
                      </Stack>
                    </Box>
                  ))}
                </Stack>
              </CardContent>
            </Card>
          ))}

          {exam.vitalSigns && (
            <Card sx={{ mb: 2 }}>
              <CardContent>
                <Typography variant="h6" sx={{ fontWeight: 700, mb: 1.5 }}>
                  Avaliação Cardíaca (Auscultação)
                </Typography>

                <Stack spacing={0.5}>
                  <Field label="Frequência" value={exam.vitalSigns.cardiac.frequencia} />
                  <Field label="Ritmo Sinusal" value={exam.vitalSigns.cardiac.ritmoSinusal} />
                  <Field label="Pulso" value={exam.vitalSigns.cardiac.pulso} />
                  <Field label="Exame Complementares" value={exam.vitalSigns.cardiac.exameComplementares} />
                  <Field label="Após Exercício" value={exam.vitalSigns.cardiac.aposExercicio} />
                  <Field label="OBS" value={exam.vitalSigns.cardiac.obs} />
                </Stack>

                <Divider sx={{ my: 1.5 }} />

                <Typography variant="h6" sx={{ fontWeight: 700, mb: 1.5 }}>
                  Avaliação Respiratória
                </Typography>

                <Stack spacing={0.5}>
                  <Field label="Narinas" value={exam.vitalSigns.respiratory.narinas} />
                  <Field label="Linfonodos" value={exam.vitalSigns.respiratory.linfonodos} />
                  <Field label="Frequência" value={exam.vitalSigns.respiratory.frequencia} />
                  <Field label="Auscultação" value={exam.vitalSigns.respiratory.auscultacao} />
                  <Field label="Tosse espontânea" value={exam.vitalSigns.respiratory.tosseEspontanea} />
                  <Field label="Respiração em Repouso" value={exam.vitalSigns.respiratory.respiracaoRepouso} />
                  <Field
                    label="Respiração após exercício"
                    value={exam.vitalSigns.respiratory.respiracaoAposExercicio}
                  />
                </Stack>
              </CardContent>
            </Card>
          )}

          <Card sx={{ mb: 2 }}>
            <CardContent>
              <Typography variant="h6" sx={{ fontWeight: 700, mb: 1.5 }}>
                Avaliação do Sistema Músculo Esquelético
              </Typography>

              <Field label="Avaliação geral" value={exam.musculoskeletalAssessment} />

              {exam.flexionTests && (
                <Box sx={{ mt: 1.5, overflowX: "auto" }}>
                  <Typography sx={{ fontWeight: 600, mb: 1 }}>Testes de Flexão</Typography>

                  {FLEXION_LIMBS.map(({ limb, joints }) => (
                    <Box key={limb} sx={{ mb: 1 }}>
                      <Typography sx={{ fontWeight: 600 }} color="text.secondary">
                        {limb}
                      </Typography>

                      <Stack spacing={0.25}>
                        {joints.map((joint) => {
                          const entry = exam.flexionTests?.[flexionKey(limb, joint)];
                          return (
                            <Typography key={joint} variant="body2" color="text.secondary">
                              {joint} — Flexão: {entry?.flexion || "-"} · Trote após 1 min: {entry?.trotAfter || "-"}
                            </Typography>
                          );
                        })}
                      </Stack>
                    </Box>
                  ))}
                </Box>
              )}
            </CardContent>
          </Card>

          <Card sx={{ mb: 2 }}>
            <CardContent>
              <Typography variant="h6" sx={{ fontWeight: 700, mb: 1.5 }}>
                Exame Radiológico
              </Typography>

              <Field label="Radiografias realizadas" value={exam.radiographsPerformed ? "Sim" : "Não"} />

              {exam.radiographsPerformed && (
                <>
                  {exam.radiographAxialFindings && (
                    <Box sx={{ mt: 1.5 }}>
                      <Typography sx={{ fontWeight: 600, mb: 0.5 }}>Avaliação das Radiografias</Typography>

                      <Stack spacing={0.25}>
                        {RADIOGRAPH_AXIAL_REGIONS.map((region) => (
                          <Field
                            key={region}
                            label={region}
                            value={exam.radiographAxialFindings?.[region]}
                          />
                        ))}
                      </Stack>
                    </Box>
                  )}

                  {exam.radiographLimbFindings &&
                    RADIOGRAPH_LIMB_GROUPS.map(({ limbGroup, structures }) => (
                      <Box key={limbGroup} sx={{ mt: 1.5 }}>
                        <Typography sx={{ fontWeight: 600, mb: 0.5 }}>{limbGroup}</Typography>

                        <Stack spacing={0.25}>
                          {RADIOGRAPH_SIDES.map((side) =>
                            structures.map((structure) => {
                              const value = exam.radiographLimbFindings?.[radiographLimbKey(limbGroup, side, structure)];
                              if (!value) return null;
                              return (
                                <Field
                                  key={radiographLimbKey(limbGroup, side, structure)}
                                  label={`${structure} ${side}`}
                                  value={value}
                                />
                              );
                            }),
                          )}
                        </Stack>
                      </Box>
                    ))}

                  <Stack spacing={0.5} sx={{ mt: 1.5 }}>
                    <Field label="Observação" value={exam.radiographObservation} />
                    <Field label="Classificação radiográfica" value={exam.radiographFindingsRating} />
                    <Field label="Classificação ultrassonográfica" value={exam.ultrasoundFindingsRating} />
                  </Stack>
                </>
              )}
            </CardContent>
          </Card>

          <Card sx={{ mb: 2 }}>
            <CardContent>
              <Typography variant="h6" sx={{ fontWeight: 700, mb: 1.5 }}>
                Conclusão
              </Typography>

              <Stack spacing={0.5}>
                <Field label="Trabalho Montado" value={exam.mountedWork} />
                {exam.conclusion && <Typography sx={{ mt: 0.5 }}>{exam.conclusion}</Typography>}
              </Stack>
            </CardContent>
          </Card>
        </>
      )}

      <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
        <Button
          variant={result === "APROVADO" ? "contained" : "outlined"}

          color="success"
          startIcon={<CheckCircleIcon />}
          onClick={() => setExamResult("APROVADO")}
          disabled={updatePurchaseExam.isPending}
          fullWidth
        >
          Aprovar
        </Button>

        <Button
          variant={result === "REPROVADO" ? "contained" : "outlined"}
          color="error"
          startIcon={<CancelIcon />}
          onClick={() => setExamResult("REPROVADO")}
          disabled={updatePurchaseExam.isPending}
          fullWidth
        >
          Reprovar
        </Button>
      </Stack>

      {updatePurchaseExam.isError && (
        <Typography variant="body2" sx={{ color: "error.main", mt: 2 }}>
          {updatePurchaseExam.error instanceof Error ? updatePurchaseExam.error.message : "Não foi possível salvar o resultado do exame."}
        </Typography>
      )}

      {pdfError && (
        <Typography variant="body2" sx={{ color: "error.main", mt: 2 }}>
          Não foi possível gerar o PDF do exame. Tente novamente.
        </Typography>
      )}
    </Box>
  );
}
