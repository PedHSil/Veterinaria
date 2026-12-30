import {
  Box,
  Button,
  Card,
  CardContent,
  Divider,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import SaveIcon from "@mui/icons-material/Save";

import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import type { ClinicalEvaluation, EvalSection } from "../../types/clinicalEvaluation";
import { createDefaultClinicalSections } from "../../constants/clinicalEvaluationTemplate";
import { useAnimalsQuery } from "../../hooks/api/useAnimals";
import { useClientsQuery } from "../../hooks/api/useClients";
import {
  useCreateClinicalEvaluationMutation,
  useUpdateClinicalEvaluationMutation,
} from "../../hooks/api/useClinicalEvaluations";
import { useAuth } from "../../hooks/useAuth";

interface ClinicalEvaluationFormProps {
  /** Presente em modo de edição; ausente em modo de criação. */
  evaluation?: ClinicalEvaluation;
}

export default function ClinicalEvaluationForm({ evaluation }: ClinicalEvaluationFormProps) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isEditing = Boolean(evaluation);

  const { data: animals = [] } = useAnimalsQuery();
  const { data: clients = [] } = useClientsQuery();
  const createEvaluation = useCreateClinicalEvaluationMutation();
  const updateEvaluation = useUpdateClinicalEvaluationMutation();
  const saving = createEvaluation.isPending || updateEvaluation.isPending;
  const saveError = createEvaluation.isError || updateEvaluation.isError;

  const clientsById = useMemo(() => new Map(clients.map((c) => [c.id, c])), [clients]);

  // "registered": animal já cadastrado (animalId). "typed": nome digitado.
  const [animalMode, setAnimalMode] = useState<"registered" | "typed">(
    evaluation && !evaluation.animalId ? "typed" : "registered",
  );
  const [animalId, setAnimalId] = useState(evaluation?.animalId ?? "");
  const [animalName, setAnimalName] = useState(evaluation?.animalName ?? "");

  const [date, setDate] = useState(evaluation?.date ?? new Date().toISOString().slice(0, 10));
  const [veterinarian, setVeterinarian] = useState(evaluation?.veterinarian ?? user?.name ?? "");
  const [veterinarianCrmv, setVeterinarianCrmv] = useState(evaluation?.veterinarianCrmv ?? "");
  const [ownerName, setOwnerName] = useState(evaluation?.ownerName ?? "");
  const [age, setAge] = useState(evaluation?.age ?? "");
  const [breed, setBreed] = useState(evaluation?.breed ?? "");
  const [coat, setCoat] = useState(evaluation?.coat ?? "");
  const [registration, setRegistration] = useState(evaluation?.registration ?? "");
  const [weight, setWeight] = useState(evaluation?.weight ?? "");

  const [sections, setSections] = useState<EvalSection[]>(
    evaluation?.sections ?? createDefaultClinicalSections(),
  );
  const [notes, setNotes] = useState(evaluation?.notes ?? "");
  const [touched, setTouched] = useState(false);

  // Ao escolher um animal cadastrado, preenche o cabeçalho com o que já
  // existe no cadastro (só os campos ainda vazios - não sobrescreve o que a
  // vet já digitou).
  const handleSelectAnimal = (id: string) => {
    setAnimalId(id);
    const animal = animals.find((a) => a.id === id);
    if (!animal) return;
    setBreed((v) => v || animal.breed || "");
    setCoat((v) => v || animal.color || "");
    setRegistration((v) => v || animal.identification || "");
    setWeight((v) => v || (animal.weight ? `${animal.weight} kg` : ""));
    const ownerId = animal.ownerIds[0];
    const owner = ownerId ? clientsById.get(ownerId) : undefined;
    if (owner) setOwnerName((v) => v || owner.name);
  };

  const updateField = (sectionIdx: number, groupIdx: number, fieldIdx: number, value: string) => {
    setSections((current) =>
      current.map((section, si) =>
        si !== sectionIdx
          ? section
          : {
              ...section,
              groups: section.groups.map((group, gi) =>
                gi !== groupIdx
                  ? group
                  : {
                      ...group,
                      fields: group.fields.map((field, fi) =>
                        fi !== fieldIdx ? field : { ...field, value },
                      ),
                    },
              ),
            },
      ),
    );
  };

  const animalValid = animalMode === "registered" ? animalId !== "" : animalName.trim() !== "";
  const canSave = animalValid && date !== "" && veterinarian.trim() !== "";

  const handleSave = async () => {
    setTouched(true);
    if (!canSave || saving) return;

    const payload = {
      animalId: animalMode === "registered" ? animalId || null : null,
      animalName: animalMode === "typed" ? animalName.trim() : "",
      date,
      veterinarian: veterinarian.trim(),
      veterinarianCrmv: veterinarianCrmv.trim(),
      ownerName: ownerName.trim(),
      age: age.trim(),
      breed: breed.trim(),
      coat: coat.trim(),
      registration: registration.trim(),
      weight: weight.trim(),
      sections,
      notes: notes.trim(),
    };

    try {
      if (evaluation) {
        await updateEvaluation.mutateAsync({ id: evaluation.id, input: payload });
        navigate(`/clinical-evaluations/${evaluation.id}`);
      } else {
        const created = await createEvaluation.mutateAsync(payload);
        navigate(`/clinical-evaluations/${created.id}`);
      }
    } catch {
      // erro mostrado abaixo (saveError)
    }
  };

  return (
    <Box sx={{ width: "100%", pb: 4 }}>
      <Button
        startIcon={<ArrowBackIcon />}
        onClick={() => navigate(evaluation ? `/clinical-evaluations/${evaluation.id}` : "/clinical-evaluations")}
        sx={{ mb: 2 }}
      >
        Voltar
      </Button>

      <Typography variant="h4" sx={{ fontWeight: 700, mb: 3 }}>
        {isEditing ? "Editar avaliação clínica" : "Nova avaliação clínica"}
      </Typography>

      <Stack spacing={2}>
        {/* Animal */}
        <Card>
          <CardContent>
            <Stack spacing={2}>
              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                Animal
              </Typography>

              <TextField
                select
                fullWidth
                label="Animal cadastrado?"
                value={animalMode}
                onChange={(e) => setAnimalMode(e.target.value as "registered" | "typed")}
              >
                <MenuItem value="registered">Sim — escolher da lista</MenuItem>
                <MenuItem value="typed">Não — digitar o nome</MenuItem>
              </TextField>

              {animalMode === "registered" ? (
                <TextField
                  select
                  fullWidth
                  required
                  label="Animal"
                  value={animalId}
                  onChange={(e) => handleSelectAnimal(e.target.value)}
                  error={touched && !animalValid}
                  helperText={touched && !animalValid ? "Selecione o animal" : " "}
                >
                  <MenuItem value="">Selecione</MenuItem>
                  {animals.map((animal) => (
                    <MenuItem key={animal.id} value={animal.id}>
                      {animal.name}
                      {animal.identification ? ` — ${animal.identification}` : ""}
                    </MenuItem>
                  ))}
                </TextField>
              ) : (
                <TextField
                  fullWidth
                  required
                  label="Nome do animal"
                  value={animalName}
                  onChange={(e) => setAnimalName(e.target.value)}
                  error={touched && !animalValid}
                  helperText={touched && !animalValid ? "Informe o nome do animal" : " "}
                />
              )}
            </Stack>
          </CardContent>
        </Card>

        {/* Cabeçalho do laudo */}
        <Card>
          <CardContent>
            <Stack spacing={2}>
              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                Dados do laudo
              </Typography>

              <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 2 }}>
                <TextField
                  type="date"
                  label="Data"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  slotProps={{ inputLabel: { shrink: true } }}
                  required
                  error={touched && date === ""}
                />
                <TextField label="Proprietário" value={ownerName} onChange={(e) => setOwnerName(e.target.value)} />
                <TextField label="Idade" value={age} onChange={(e) => setAge(e.target.value)} />
                <TextField label="Raça" value={breed} onChange={(e) => setBreed(e.target.value)} />
                <TextField label="Pelagem" value={coat} onChange={(e) => setCoat(e.target.value)} />
                <TextField label="Registro" value={registration} onChange={(e) => setRegistration(e.target.value)} />
                <TextField label="Peso" value={weight} onChange={(e) => setWeight(e.target.value)} placeholder="ex: 450 kg" />
                <TextField
                  label="Veterinário(a)"
                  value={veterinarian}
                  onChange={(e) => setVeterinarian(e.target.value)}
                  required
                  error={touched && veterinarian.trim() === ""}
                />
                <TextField label="CRMV" value={veterinarianCrmv} onChange={(e) => setVeterinarianCrmv(e.target.value)} />
              </Box>
            </Stack>
          </CardContent>
        </Card>

        {/* Seções do exame */}
        {sections.map((section, sectionIdx) => (
          <Card key={section.title}>
            <CardContent>
              <Typography variant="h6" sx={{ fontWeight: 700, mb: 1.5 }}>
                {section.title}
              </Typography>

              <Stack spacing={2.5}>
                {section.groups.map((group, groupIdx) => (
                  <Box key={group.group ?? `g${groupIdx}`}>
                    {group.group && (
                      <>
                        <Typography variant="overline" color="text.secondary">
                          {group.group}
                        </Typography>
                        <Divider sx={{ mb: 1.5 }} />
                      </>
                    )}

                    <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 1.5 }}>
                      {group.fields.map((field, fieldIdx) =>
                        field.label === "" ? (
                          <TextField
                            key={fieldIdx}
                            fullWidth
                            multiline
                            minRows={3}
                            label={section.title}
                            value={field.value}
                            onChange={(e) => updateField(sectionIdx, groupIdx, fieldIdx, e.target.value)}
                            sx={{ gridColumn: { sm: "1 / -1" } }}
                          />
                        ) : (
                          <TextField
                            key={fieldIdx}
                            fullWidth
                            label={field.label}
                            value={field.value}
                            onChange={(e) => updateField(sectionIdx, groupIdx, fieldIdx, e.target.value)}
                          />
                        ),
                      )}
                    </Box>
                  </Box>
                ))}
              </Stack>
            </CardContent>
          </Card>
        ))}

        {/* Observações */}
        <Card>
          <CardContent>
            <Typography variant="h6" sx={{ fontWeight: 700, mb: 1.5 }}>
              Observações
            </Typography>
            <TextField fullWidth multiline minRows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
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
          {saving ? "Salvando..." : isEditing ? "Salvar alterações" : "Criar avaliação"}
        </Button>

        {touched && !canSave && (
          <Typography variant="body2" sx={{ color: "error.main", textAlign: "center" }}>
            Revise os campos destacados acima para continuar.
          </Typography>
        )}

        {saveError && (
          <Typography variant="body2" sx={{ color: "error.main", textAlign: "center" }}>
            Não foi possível salvar a avaliação. Tente novamente.
          </Typography>
        )}
      </Stack>
    </Box>
  );
}
