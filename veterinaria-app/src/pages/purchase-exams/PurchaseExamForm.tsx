import {
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  Chip,
  Divider,
  FormControlLabel,
  ListItemText,
  MenuItem,
  OutlinedInput,
  Radio,
  RadioGroup,
  Select,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import type { SelectChangeEvent } from "@mui/material";

import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import SaveIcon from "@mui/icons-material/Save";

import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import type {
  ChecklistSection,
  FlexionTests,
  NewPurchaseExamInput,
  PurchaseExam,
  RadiographAxialFindings,
  RadiographLimbFindings,
  VitalSigns,
} from "../../types/purchaseExam";
import {
  createDefaultChecklistSections,
  createDefaultFlexionTests,
  createDefaultRadiographAxialFindings,
  createDefaultRadiographLimbFindings,
  createDefaultVitalSigns,
  FLEXION_LIMBS,
  flexionKey,
  MUSCULOSKELETAL_OPTIONS,
  RADIOGRAPH_AXIAL_REGIONS,
  RADIOGRAPH_LIMB_GROUPS,
  RADIOGRAPH_RATING_OPTIONS,
  RADIOGRAPH_SIDES,
  radiographLimbKey,
} from "../../constants/purchaseExamTemplate";
import { useAnimalsQuery } from "../../hooks/api/useAnimals";
import { useClientsQuery } from "../../hooks/api/useClients";
import {
  useCreatePurchaseExamMutation,
  useUpdatePurchaseExamMutation,
} from "../../hooks/api/usePurchaseExams";
import { useAuth } from "../../hooks/useAuth";
import { isValidPhoneBR, isPositiveNumber } from "../../utils/validation";

const examTypeOptions = ["Clínico", "Hemograma", "Bioquímico", "Raio-X", "Ultrassom", "Claudicação"];

interface PurchaseExamFormProps {
  /** Presente em modo de edição; ausente em modo de criação. */
  exam?: PurchaseExam;
}

export default function PurchaseExamForm({ exam }: PurchaseExamFormProps) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isEditing = Boolean(exam);

  const { data: animals = [] } = useAnimalsQuery();
  const { data: clients = [] } = useClientsQuery();
  const createPurchaseExam = useCreatePurchaseExamMutation();
  const updatePurchaseExam = useUpdatePurchaseExamMutation();
  const saving = createPurchaseExam.isPending || updatePurchaseExam.isPending;
  const saveError = createPurchaseExam.isError || updatePurchaseExam.isError;

  const clientsById = useMemo(() => new Map(clients.map((client) => [client.id, client])), [clients]);

  // "registered": animal escolhido de um Animal ja cadastrado na plataforma
  // (animalId). "typed": animal ainda nao cadastrado - nome digitado a mao
  // (animalName). Em edicao, comeca no modo que o exame ja estava.
  const [animalMode, setAnimalMode] = useState<"registered" | "typed">(
    exam && !exam.animalId ? "typed" : "registered",
  );
  const [animalId, setAnimalId] = useState(exam?.animalId ?? "");
  const [animalName, setAnimalName] = useState(exam?.animalName ?? "");
  const [requesterName, setRequesterName] = useState(exam?.requesterName ?? "");
  const [requesterPhone, setRequesterPhone] = useState(exam?.requesterPhone ?? "");
  const [ownerName, setOwnerName] = useState(exam?.ownerName ?? "");
  const [trainingLevel, setTrainingLevel] = useState(exam?.trainingLevel ?? "");
  const [purpose, setPurpose] = useState(exam?.purpose ?? "");
  const [examLocation, setExamLocation] = useState(exam?.examLocation ?? "");
  const [height, setHeight] = useState(exam?.height ?? "");
  const [registration, setRegistration] = useState(exam?.registration ?? "");
  const [passport, setPassport] = useState(exam?.passport ?? "");

  const [date, setDate] = useState(exam?.date ?? new Date().toISOString().slice(0, 10));
  const [veterinarian, setVeterinarian] = useState(exam?.veterinarian ?? user?.name ?? "Veterinário");
  const [veterinarianCrmv, setVeterinarianCrmv] = useState(exam?.veterinarianCrmv ?? "");
  const [examTypes, setExamTypes] = useState<string[]>(exam?.examTypes ?? []);
  const [price, setPrice] = useState(exam?.price ?? "");
  const [notes, setNotes] = useState(exam?.notes ?? "");

  const [hasAbnormalFindings, setHasAbnormalFindings] = useState(exam?.hasAbnormalFindings ?? false);
  const [checklistSections, setChecklistSections] = useState<ChecklistSection[]>(
    exam?.checklistSections ?? createDefaultChecklistSections(),
  );
  const [vitalSigns, setVitalSigns] = useState<VitalSigns>(exam?.vitalSigns ?? createDefaultVitalSigns());

  const [musculoskeletalAssessment, setMusculoskeletalAssessment] = useState(
    exam?.musculoskeletalAssessment ?? "",
  );
  const [flexionTests, setFlexionTests] = useState<FlexionTests>(
    exam?.flexionTests ?? createDefaultFlexionTests(),
  );

  const [radiographsPerformed, setRadiographsPerformed] = useState(exam?.radiographsPerformed ?? false);
  const [radiographAxialFindings, setRadiographAxialFindings] = useState<RadiographAxialFindings>(
    exam?.radiographAxialFindings ?? createDefaultRadiographAxialFindings(),
  );
  const [radiographLimbFindings, setRadiographLimbFindings] = useState<RadiographLimbFindings>(
    exam?.radiographLimbFindings ?? createDefaultRadiographLimbFindings(),
  );
  const [radiographObservation, setRadiographObservation] = useState(exam?.radiographObservation ?? "");
  const [radiographFindingsRating, setRadiographFindingsRating] = useState(
    exam?.radiographFindingsRating ?? "",
  );
  const [ultrasoundFindingsRating, setUltrasoundFindingsRating] = useState(
    exam?.ultrasoundFindingsRating ?? "",
  );

  const [mountedWork, setMountedWork] = useState(exam?.mountedWork ?? "");
  const [conclusion, setConclusion] = useState(exam?.conclusion ?? "");
  const [imagesLink, setImagesLink] = useState(exam?.imagesLink ?? "");

  const [touched, setTouched] = useState(false);

  const phoneValid = isValidPhoneBR(requesterPhone);
  const priceValid = isPositiveNumber(price);
  const animalValid = animalMode === "registered" ? animalId !== "" : animalName.trim() !== "";

  const canSave =
    animalValid &&
    requesterName.trim() !== "" &&
    requesterPhone.trim() !== "" &&
    phoneValid &&
    examTypes.length > 0 &&
    priceValid;

  const handleExamTypesChange = (event: SelectChangeEvent<string[]>) => {
    const value = event.target.value;
    setExamTypes(typeof value === "string" ? value.split(",") : value);
  };

  const setChecklistRow = (
    sectionIndex: number,
    groupIndex: number,
    rowIndex: number,
    patch: Partial<{ normal: boolean; note: string }>,
  ) => {
    setChecklistSections((current) =>
      current.map((section, sIdx) => {
        if (sIdx !== sectionIndex) return section;

        return {
          ...section,
          groups: section.groups.map((group, gIdx) => {
            if (gIdx !== groupIndex) return group;

            return {
              ...group,
              rows: group.rows.map((row, rIdx) => (rIdx === rowIndex ? { ...row, ...patch } : row)),
            };
          }),
        };
      }),
    );
  };

  const setVital = (kind: "cardiac" | "respiratory", field: string, value: string) => {
    setVitalSigns((current) => ({
      ...current,
      [kind]: { ...current[kind], [field]: value },
    }));
  };

  const setFlexion = (limb: string, joint: string, field: "flexion" | "trotAfter", value: string) => {
    const key = flexionKey(limb, joint);
    setFlexionTests((current) => ({
      ...current,
      [key]: { ...(current[key] ?? { flexion: "", trotAfter: "" }), [field]: value },
    }));
  };

  const setRadiographAxial = (region: string, value: string) => {
    setRadiographAxialFindings((current) => ({ ...current, [region]: value }));
  };

  const setRadiographLimb = (limbGroup: string, side: string, structure: string, value: string) => {
    const key = radiographLimbKey(limbGroup, side, structure);
    setRadiographLimbFindings((current) => ({ ...current, [key]: value }));
  };

  const handleSave = async () => {
    setTouched(true);

    if (!canSave || saving) return;

    const payload: NewPurchaseExamInput = {
      animalId: animalMode === "registered" ? animalId : null,
      animalName: animalMode === "registered" ? "" : animalName,
      requesterName,
      requesterPhone,
      date,
      veterinarian,
      examTypes,
      price,
      notes,
      ownerName,
      trainingLevel,
      purpose,
      examLocation,
      height,
      registration,
      passport,
      hasAbnormalFindings,
      checklistSections,
      vitalSigns,
      musculoskeletalAssessment,
      flexionTests,
      radiographsPerformed,
      radiographAxialFindings,
      radiographLimbFindings,
      radiographObservation,
      radiographFindingsRating,
      ultrasoundFindingsRating,
      mountedWork,
      conclusion,
      imagesLink,
      veterinarianCrmv,
    };

    if (isEditing && exam) {
      await updatePurchaseExam.mutateAsync({ id: exam.id, input: payload });
      navigate(`/purchase-exams/${exam.id}`);
    } else {
      const created = await createPurchaseExam.mutateAsync(payload);
      navigate(`/purchase-exams/${created.id}`);
    }
  };

  return (
    <Box sx={{ width: "100%", pb: 4 }}>
      <Box sx={{ mb: 3 }}>
        <Button
          startIcon={<ArrowBackIcon />}
          onClick={() => navigate(isEditing && exam ? `/purchase-exams/${exam.id}` : "/purchase-exams")}
          sx={{ mb: 1 }}
        >
          Voltar
        </Button>

        <Typography variant="h4" sx={{ fontWeight: 700 }}>
          {isEditing ? "Editar exame de compra" : "Novo exame de compra"}
        </Typography>

        <Typography color="text.secondary" sx={{ mt: 0.5 }}>
          Protocolo completo de exame de compra — segue o mesmo formato do PDF gerado ao final.
        </Typography>
      </Box>

      <Stack spacing={2}>
        <Card>
          <CardContent>
            <Stack spacing={2}>
              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                Animal
              </Typography>

              <RadioGroup
                row
                value={animalMode}
                onChange={(event) => setAnimalMode(event.target.value as "registered" | "typed")}
              >
                <FormControlLabel value="registered" control={<Radio />} label="Animal cadastrado na plataforma" />
                <FormControlLabel value="typed" control={<Radio />} label="Animal ainda não cadastrado" />
              </RadioGroup>

              {animalMode === "registered" ? (
                <TextField
                  fullWidth
                  required
                  select
                  label="Animal a ser examinado"
                  value={animalId}
                  onChange={(event) => setAnimalId(event.target.value)}
                  error={touched && animalId === ""}
                  helperText={touched && animalId === "" ? "Selecione o animal" : " "}
                >
                  <MenuItem value="">Selecione</MenuItem>

                  {animals.map((animal) => {
                    const ownerNames = animal.ownerIds
                      .map((ownerId) => clientsById.get(ownerId)?.name)
                      .filter(Boolean)
                      .join(", ");

                    return (
                      <MenuItem key={animal.id} value={animal.id}>
                        {animal.name} ({animal.identification}) — {ownerNames || "Proprietário desconhecido"}
                      </MenuItem>
                    );
                  })}
                </TextField>
              ) : (
                <TextField
                  fullWidth
                  required
                  label="Nome do animal"
                  placeholder="Animal ainda não cadastrado na plataforma"
                  value={animalName}
                  onChange={(event) => setAnimalName(event.target.value)}
                  error={touched && animalName.trim() === ""}
                  helperText={
                    touched && animalName.trim() === ""
                      ? "Informe o nome do animal"
                      : "Use quando o animal ainda não está cadastrado como Animal de um cliente"
                  }
                />
              )}

              <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                <TextField
                  fullWidth
                  label="Altura"
                  placeholder="Ex: 1,46 mts"
                  value={height}
                  onChange={(event) => setHeight(event.target.value)}
                />

                <TextField
                  fullWidth
                  label="Registro"
                  value={registration}
                  onChange={(event) => setRegistration(event.target.value)}
                />

                <TextField
                  fullWidth
                  label="Passaporte"
                  value={passport}
                  onChange={(event) => setPassport(event.target.value)}
                />
              </Stack>
            </Stack>
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <Stack spacing={2}>
              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                Identificação
              </Typography>

              <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                <TextField
                  fullWidth
                  required
                  label="Cliente (interessado na compra)"
                  value={requesterName}
                  onChange={(event) => setRequesterName(event.target.value)}
                  error={touched && requesterName.trim() === ""}
                  helperText={touched && requesterName.trim() === "" ? "Informe o nome" : " "}
                />

                <TextField
                  fullWidth
                  required
                  label="Telefone do cliente"
                  value={requesterPhone}
                  onChange={(event) => setRequesterPhone(event.target.value)}
                  error={touched && (!phoneValid || requesterPhone.trim() === "")}
                  helperText={
                    touched && requesterPhone.trim() === ""
                      ? "Informe o telefone"
                      : touched && !phoneValid
                        ? "Telefone deve ter 10 ou 11 dígitos"
                        : " "
                  }
                />
              </Stack>

              <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                <TextField
                  fullWidth
                  label="Proprietário do animal"
                  value={ownerName}
                  onChange={(event) => setOwnerName(event.target.value)}
                />

                <TextField
                  fullWidth
                  label="Local do exame"
                  value={examLocation}
                  onChange={(event) => setExamLocation(event.target.value)}
                />
              </Stack>

              <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                <TextField
                  fullWidth
                  label="Nível de treinamento"
                  value={trainingLevel}
                  onChange={(event) => setTrainingLevel(event.target.value)}
                />

                <TextField
                  fullWidth
                  label="Utilização do propósito"
                  value={purpose}
                  onChange={(event) => setPurpose(event.target.value)}
                />
              </Stack>
            </Stack>
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <Stack spacing={2}>
              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                Exame de Compra
              </Typography>

              <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                <TextField
                  fullWidth
                  type="date"
                  label="Data"
                  value={date}
                  onChange={(event) => setDate(event.target.value)}
                  slotProps={{ inputLabel: { shrink: true } }}
                />

                <TextField
                  fullWidth
                  label="Veterinário examinador"
                  value={veterinarian}
                  onChange={(event) => setVeterinarian(event.target.value)}
                />

                <TextField
                  fullWidth
                  label="CRMV"
                  value={veterinarianCrmv}
                  onChange={(event) => setVeterinarianCrmv(event.target.value)}
                />
              </Stack>

              <Box>
                <Typography variant="body2" sx={{ mb: 0.5 }}>
                  Tipos de exame{" "}
                  {touched && examTypes.length === 0 && (
                    <Typography component="span" variant="body2" color="error.main">
                      — selecione ao menos um
                    </Typography>
                  )}
                </Typography>

                <Select
                  fullWidth
                  multiple
                  displayEmpty
                  value={examTypes}
                  onChange={handleExamTypesChange}
                  input={<OutlinedInput />}
                  renderValue={(selected) =>
                    selected.length === 0 ? (
                      <Typography color="text.secondary">Selecione</Typography>
                    ) : (
                      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.5 }}>
                        {selected.map((value) => (
                          <Chip key={value} label={value} size="small" />
                        ))}
                      </Box>
                    )
                  }
                >
                  {examTypeOptions.map((option) => (
                    <MenuItem key={option} value={option}>
                      <Checkbox checked={examTypes.includes(option)} />
                      <ListItemText primary={option} />
                    </MenuItem>
                  ))}
                </Select>
              </Box>

              <TextField
                fullWidth
                type="number"
                label="Valor (R$)"
                value={price}
                onChange={(event) => setPrice(event.target.value)}
                error={touched && !priceValid}
                helperText={touched && !priceValid ? "Informe um valor positivo" : " "}
              />

              <TextField
                fullWidth
                multiline
                minRows={3}
                label="Observações"
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
              />
            </Stack>
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <Stack spacing={2}>
              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                Exame Clínico
              </Typography>

              <RadioGroup
                row
                value={hasAbnormalFindings ? "abnormal" : "normal"}
                onChange={(event) => setHasAbnormalFindings(event.target.value === "abnormal")}
              >
                <FormControlLabel value="normal" control={<Radio />} label="Nenhum Achado" />
                <FormControlLabel value="abnormal" control={<Radio />} label="Achados Anormais" />
              </RadioGroup>
            </Stack>
          </CardContent>
        </Card>

        {checklistSections.map((section, sectionIndex) => (
          <Card key={section.title}>
            <CardContent>
              <Stack spacing={2}>
                <Typography variant="h6" sx={{ fontWeight: 700 }}>
                  {section.title}
                </Typography>

                {section.groups.map((group, groupIndex) => (
                  <Box key={group.group ?? groupIndex}>
                    {group.group && (
                      <Typography sx={{ fontWeight: 600, mb: 1 }}>{group.group}</Typography>
                    )}

                    <Stack spacing={1.5}>
                      {group.rows.map((row, rowIndex) => (
                        <Box key={row.label}>
                          <Stack
                            direction={{ xs: "column", sm: "row" }}
                            spacing={1.5}
                            sx={{ alignItems: { sm: "center" } }}
                          >
                            <Typography sx={{ flex: 1, minWidth: 0 }}>{row.label}</Typography>

                            <RadioGroup
                              row
                              value={row.normal ? "normal" : "abnormal"}
                              onChange={(event) =>
                                setChecklistRow(sectionIndex, groupIndex, rowIndex, {
                                  normal: event.target.value === "normal",
                                })
                              }
                            >
                              <FormControlLabel value="normal" control={<Radio size="small" />} label="Normal" />
                              <FormControlLabel value="abnormal" control={<Radio size="small" />} label="Anormal" />
                            </RadioGroup>
                          </Stack>

                          {!row.normal && (
                            <TextField
                              fullWidth
                              size="small"
                              placeholder="Descreva o achado anormal..."
                              value={row.note}
                              onChange={(event) =>
                                setChecklistRow(sectionIndex, groupIndex, rowIndex, {
                                  note: event.target.value,
                                })
                              }
                              sx={{ mt: 0.5 }}
                            />
                          )}
                        </Box>
                      ))}
                    </Stack>
                  </Box>
                ))}
              </Stack>
            </CardContent>
          </Card>
        ))}

        <Card>
          <CardContent>
            <Stack spacing={2}>
              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                Avaliação Cardíaca (Auscultação)
              </Typography>

              <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                <TextField
                  fullWidth
                  label="Frequência"
                  value={vitalSigns.cardiac.frequencia}
                  onChange={(event) => setVital("cardiac", "frequencia", event.target.value)}
                />
                <TextField
                  fullWidth
                  label="Ritmo Sinusal"
                  value={vitalSigns.cardiac.ritmoSinusal}
                  onChange={(event) => setVital("cardiac", "ritmoSinusal", event.target.value)}
                />
                <TextField
                  fullWidth
                  label="Pulso"
                  value={vitalSigns.cardiac.pulso}
                  onChange={(event) => setVital("cardiac", "pulso", event.target.value)}
                />
              </Stack>

              <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                <TextField
                  fullWidth
                  label="Exame Complementares"
                  value={vitalSigns.cardiac.exameComplementares}
                  onChange={(event) => setVital("cardiac", "exameComplementares", event.target.value)}
                />
                <TextField
                  fullWidth
                  label="Após Exercício"
                  value={vitalSigns.cardiac.aposExercicio}
                  onChange={(event) => setVital("cardiac", "aposExercicio", event.target.value)}
                />
              </Stack>

              <TextField
                fullWidth
                label="OBS"
                value={vitalSigns.cardiac.obs}
                onChange={(event) => setVital("cardiac", "obs", event.target.value)}
              />

              <Divider />

              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                Avaliação Respiratória
              </Typography>

              <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                <TextField
                  fullWidth
                  label="Narinas"
                  value={vitalSigns.respiratory.narinas}
                  onChange={(event) => setVital("respiratory", "narinas", event.target.value)}
                />
                <TextField
                  fullWidth
                  label="Linfonodos"
                  value={vitalSigns.respiratory.linfonodos}
                  onChange={(event) => setVital("respiratory", "linfonodos", event.target.value)}
                />
                <TextField
                  fullWidth
                  label="Frequência"
                  value={vitalSigns.respiratory.frequencia}
                  onChange={(event) => setVital("respiratory", "frequencia", event.target.value)}
                />
              </Stack>

              <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                <TextField
                  fullWidth
                  label="Auscultação"
                  value={vitalSigns.respiratory.auscultacao}
                  onChange={(event) => setVital("respiratory", "auscultacao", event.target.value)}
                />
                <TextField
                  fullWidth
                  label="Tosse espontânea"
                  value={vitalSigns.respiratory.tosseEspontanea}
                  onChange={(event) => setVital("respiratory", "tosseEspontanea", event.target.value)}
                />
              </Stack>

              <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                <TextField
                  fullWidth
                  label="Respiração em Repouso"
                  value={vitalSigns.respiratory.respiracaoRepouso}
                  onChange={(event) => setVital("respiratory", "respiracaoRepouso", event.target.value)}
                />
                <TextField
                  fullWidth
                  label="Respiração após exercício"
                  value={vitalSigns.respiratory.respiracaoAposExercicio}
                  onChange={(event) => setVital("respiratory", "respiracaoAposExercicio", event.target.value)}
                />
              </Stack>
            </Stack>
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <Stack spacing={2}>
              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                Avaliação do Sistema Músculo Esquelético
              </Typography>

              <TextField
                fullWidth
                select
                label="Avaliação geral"
                value={musculoskeletalAssessment}
                onChange={(event) => setMusculoskeletalAssessment(event.target.value)}
              >
                <MenuItem value="">Selecione</MenuItem>
                {MUSCULOSKELETAL_OPTIONS.map((option) => (
                  <MenuItem key={option} value={option}>
                    {option}
                  </MenuItem>
                ))}
              </TextField>
            </Stack>
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <Stack spacing={2}>
              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                Testes de Flexão
              </Typography>

              {FLEXION_LIMBS.map(({ limb, joints }) => (
                <Box key={limb}>
                  <Typography sx={{ fontWeight: 600, mb: 1 }}>{limb}</Typography>

                  <Stack spacing={1}>
                    {joints.map((joint) => {
                      const value = flexionTests[flexionKey(limb, joint)] ?? { flexion: "", trotAfter: "" };

                      return (
                        <Stack
                          key={joint}
                          direction={{ xs: "column", sm: "row" }}
                          spacing={1.5}
                          sx={{ alignItems: { sm: "center" } }}
                        >
                          <Typography sx={{ flex: 1, minWidth: 0 }}>{joint}</Typography>

                          <TextField
                            size="small"
                            label="Flexão do Membro"
                            value={value.flexion}
                            onChange={(event) => setFlexion(limb, joint, "flexion", event.target.value)}
                            sx={{ width: { xs: "100%", sm: 200 } }}
                          />

                          <TextField
                            size="small"
                            label="Trote Após 1 Min"
                            value={value.trotAfter}
                            onChange={(event) => setFlexion(limb, joint, "trotAfter", event.target.value)}
                            sx={{ width: { xs: "100%", sm: 200 } }}
                          />
                        </Stack>
                      );
                    })}
                  </Stack>
                </Box>
              ))}
            </Stack>
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <Stack spacing={2}>
              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                Exame Radiológico
              </Typography>

              <RadioGroup
                row
                value={radiographsPerformed ? "sim" : "nao"}
                onChange={(event) => setRadiographsPerformed(event.target.value === "sim")}
              >
                <FormControlLabel value="sim" control={<Radio />} label="Sim" />
                <FormControlLabel value="nao" control={<Radio />} label="Não" />
              </RadioGroup>

              {radiographsPerformed && (
                <>
                  <Divider />

                  <Typography sx={{ fontWeight: 600 }}>Avaliação axial</Typography>

                  {RADIOGRAPH_AXIAL_REGIONS.map((region) => (
                    <TextField
                      key={region}
                      fullWidth
                      label={region}
                      value={radiographAxialFindings[region] ?? ""}
                      onChange={(event) => setRadiographAxial(region, event.target.value)}
                    />
                  ))}

                  <Divider />

                  {RADIOGRAPH_LIMB_GROUPS.map(({ limbGroup, structures }) => (
                    <Box key={limbGroup}>
                      <Typography sx={{ fontWeight: 600, mb: 1 }}>{limbGroup}</Typography>

                      <Stack spacing={1}>
                        {structures.map((structure) => (
                          <Stack
                            key={structure}
                            direction={{ xs: "column", sm: "row" }}
                            spacing={1.5}
                            sx={{ alignItems: { sm: "center" } }}
                          >
                            <Typography sx={{ flex: 1, minWidth: 0 }}>{structure}</Typography>

                            {RADIOGRAPH_SIDES.map((side) => (
                              <TextField
                                key={side}
                                size="small"
                                label={`Lado ${side}`}
                                value={radiographLimbFindings[radiographLimbKey(limbGroup, side, structure)] ?? ""}
                                onChange={(event) =>
                                  setRadiographLimb(limbGroup, side, structure, event.target.value)
                                }
                                sx={{ width: { xs: "100%", sm: 140 } }}
                              />
                            ))}
                          </Stack>
                        ))}
                      </Stack>
                    </Box>
                  ))}

                  <Divider />

                  <TextField
                    fullWidth
                    multiline
                    minRows={3}
                    label="Observação"
                    value={radiographObservation}
                    onChange={(event) => setRadiographObservation(event.target.value)}
                  />

                  <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                    <TextField
                      fullWidth
                      select
                      label="Achados Radiográficos"
                      value={radiographFindingsRating}
                      onChange={(event) => setRadiographFindingsRating(event.target.value)}
                    >
                      <MenuItem value="">Selecione</MenuItem>
                      {RADIOGRAPH_RATING_OPTIONS.map((option) => (
                        <MenuItem key={option} value={option}>
                          {option}
                        </MenuItem>
                      ))}
                    </TextField>

                    <TextField
                      fullWidth
                      select
                      label="Achados Ultrasonográficos"
                      value={ultrasoundFindingsRating}
                      onChange={(event) => setUltrasoundFindingsRating(event.target.value)}
                    >
                      <MenuItem value="">Selecione</MenuItem>
                      {RADIOGRAPH_RATING_OPTIONS.map((option) => (
                        <MenuItem key={option} value={option}>
                          {option}
                        </MenuItem>
                      ))}
                    </TextField>
                  </Stack>
                </>
              )}
            </Stack>
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <Stack spacing={2}>
              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                Conclusão
              </Typography>

              <TextField
                fullWidth
                label="Trabalho Montado"
                value={mountedWork}
                onChange={(event) => setMountedWork(event.target.value)}
              />

              <TextField
                fullWidth
                multiline
                minRows={3}
                label="Conclusão"
                value={conclusion}
                onChange={(event) => setConclusion(event.target.value)}
              />

              <TextField
                fullWidth
                label="Link do Google Drive (fotos/vídeos do exame, opcional)"
                placeholder="https://drive.google.com/..."
                value={imagesLink}
                onChange={(event) => setImagesLink(event.target.value)}
              />
            </Stack>
          </CardContent>
        </Card>

        <Button
          fullWidth
          size="large"
          variant="contained"
          startIcon={<SaveIcon />}
          onClick={handleSave}
          disabled={saving}
          sx={{ minHeight: 54, fontWeight: 700 }}
        >
          {saving ? "Salvando..." : isEditing ? "Salvar alterações" : "Salvar exame"}
        </Button>

        {touched && !canSave && (
          <Typography variant="body2" sx={{ color: "error.main", textAlign: "center" }}>
            Revise os campos destacados acima para continuar.
          </Typography>
        )}

        {saveError && (
          <Typography variant="body2" sx={{ color: "error.main", textAlign: "center" }}>
            Não foi possível salvar o exame. Tente novamente.
          </Typography>
        )}
      </Stack>
    </Box>
  );
}
