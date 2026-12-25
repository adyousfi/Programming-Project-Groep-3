import Evaluatie from "../objectModel/evaluatie.js";
import Competentie from "../objectModel/competentie.js";
import Rubriek from "../objectModel/rubriek.js";
import Stage from "../objectModel/stage.js";
import { sequelize } from "../dbConnection.js";

const createEvaluatie = async (req, res, next) => {
  const { type_evaluatie, feedback_docent, feedback_student, feedback_mentor, stage_id } =
    req.body;

  try {
    const nieuweEvaluatie = await Evaluatie.create({
      type_evaluatie,
      feedback_docent,
      feedback_student,
      feedback_mentor,
      stage_id,
    });

    return res.status(200).json({
      msg: "Evaluatie created successfully",
      data: nieuweEvaluatie,
    });
  } catch (error) {
    console.error("Error creating evaluatie: ", error);
    return res.status(500).json({
      msg: "Something went wrong while creating evaluatie",
    });
  }
};

/**
 * GET: status + bestaande evaluaties voor (stage_id, type_evaluatie)
 *
 * Response (frontend gebruikt enkel: bestaat + evaluaties[]):
 * {
 *   bestaat: boolean,
 *   evaluaties: [{ competentie_code, competentie_id, score, feedback_docent, feedback_student, feedback_mentor, type_evaluatie, datum_evaluatie }]
 * }
 */
const getEvaluatieStatus = async (req, res, next) => {
  try {
    const { stage_id, type_evaluatie } = req.query;

    if (!stage_id || !type_evaluatie) {
      return res.status(400).json({ msg: "stage_id en type_evaluatie zijn verplicht" });
    }

    const evaluaties = await Evaluatie.findAll({
      where: { stage_id: Number(stage_id), type_evaluatie },
    });

    const bestaat = evaluaties.length > 0;

    // We linken per competentie_code via Competentie.code.
    // (Evaluatie bevat competentie_id, Competentie bevat code/titel)
    const competentieIds = Array.from(new Set(evaluaties.map((e) => e.competentie_id).filter(Boolean)));
    const competenties = competentieIds.length
      ? await Competentie.findAll({ where: { competentie_id: competentieIds } })
      : [];

    const byId = Object.fromEntries(competenties.map((c) => [c.competentie_id, c]));

    const evaluatiesMapped = evaluaties.map((e) => {
      const c = e.competentie_id ? byId[e.competentie_id] : null;
      return {
        evaluatie_id: e.evaluatie_id,
        type_evaluatie: e.type_evaluatie,
        stage_id: e.stage_id,
        competentie_id: e.competentie_id,
        competentie_code: c?.code ?? null,

        datum_evaluatie: e.datum_evaluatie,
        feedback_docent: e.feedback_docent ?? '',
        feedback_student: e.feedback_student ?? '',
        feedback_mentor: e.feedback_mentor ?? '',
        score_docent: e.score_docent ?? null,
        score_student: e.score_student ?? null,
        score_mentor: e.score_mentor ?? null,
        docent_id: e.docent_id ?? null,
        ingediend_student: e.ingediend_student ?? false,
        ingediend_mentor: e.ingediend_mentor ?? false,
        ingediend_docent: e.ingediend_docent ?? false,
      };
    });
    const evaluatiesFinal = evaluatiesMapped.map((e) => ({
      ...e,
      score: e.score_docent ?? null,
    }));


    return res.status(200).json({ bestaat, evaluaties: evaluatiesFinal });
  } catch (error) {
    console.error("Error getEvaluatieStatus: ", error);
    return res.status(500).json({ msg: "Something went wrong while fetching evaluatie status" });
  }
};

/**
 * GET: controleer of er een door docent aangemaakte evaluatie bestaat
 * Query: stage_id, type_evaluatie (optional, default 'tussentijds')
 * Response: { bestaatDoorDocent: boolean }
 */
const getTussentijdsStatus = async (req, res, next) => {
  try {
    const { stage_id, type_evaluatie } = req.query;

    if (!stage_id) {
      return res.status(400).json({ msg: "stage_id is verplicht" });
    }

    const evaluaties = await Evaluatie.findAll({
      where: {
        stage_id: Number(stage_id),
        type_evaluatie: type_evaluatie || 'tussentijds',
      },
    });

    const bestaatDoorDocent = evaluaties.some((e) => e.docent_id != null);

    return res.status(200).json({ bestaatDoorDocent });
  } catch (error) {
    console.error("Error getTussentijdsStatus: ", error);
    return res.status(500).json({ msg: "Something went wrong" });
  }
};

/**
 * POST: maak evaluatie records per competentie voor gegeven stage/type
 * Body: { stage_id: number, type_evaluatie: 'tussentijds'|'finale', docent_id?: number }
 */
const createEvaluatiesPerCompetentie = async (req, res, next) => {
  try {
    const { stage_id, type_evaluatie } = req.body;
    const docent_id = req.user.user_id; // B3.7 always the logged-in teacher

    if (!stage_id || !type_evaluatie) {
      return res.status(400).json({ msg: "stage_id en type_evaluatie zijn verplicht" });
    }

    // HUIDIGE competenties: in dit project lijkt er geen stage-naar-competenties relatie.
    // Dus we nemen alle Competenties.
    // (Als er later een stageCompetentie mapping komt, vervangen we dit.)
    const competenties = await Competentie.findAll();

    // We voorkomen dubbele records: enkel aanmaken als nog niet bestaat
    const bestaande = await Evaluatie.findAll({
      where: { stage_id: Number(stage_id), type_evaluatie, competentie_id: competenties.map((c) => c.competentie_id) },
    });

    const bestaandeKey = new Set(bestaande.map((e) => String(e.competentie_id)));

    const t = await sequelize.transaction();
    try {
      const created = [];

      for (const c of competenties) {
        if (bestaandeKey.has(String(c.competentie_id))) continue;

        const nieuw = await Evaluatie.create(
          {
            type_evaluatie,
            stage_id: Number(stage_id),
            competentie_id: c.competentie_id,

            datum_evaluatie: new Date(),
            feedback_docent: null,
            feedback_student: null,
            feedback_mentor: null,
            docent_id: docent_id ?? null,
          },
          { transaction: t }
        );

        created.push(nieuw);
      }

      await t.commit();

      return res.status(201).json({
        msg: "Evaluaties per competentie aangemaakt",
        createdCount: created.length,
        data: created,
      });
    } catch (e) {
      await t.rollback();
      throw e;
    }
  } catch (error) {
    console.error("Error createEvaluatiesPerCompetentie: ", error);
    return res.status(500).json({ msg: "Something went wrong while creating evaluaties" });
  }
};

/**
 * PUT: update evaluatie per competentie voor een stage (rubriek/score/feedback)
 * Body:
 * {
 *   stage_id: number,
 *   type_evaluatie: 'tussentijds'|'finale',
 *   updates: [{
 *     competentie_code: string,
 *     score: number,              // (docent score)
 *     feedback: string,          // (docent feedback)
 *     score_student?: number,    // (student score)
 *     score_mentor?: number      // (mentor score)
 *   }]
 * }
 */
const updateEvaluatiesPerCompetentie = async (req, res, next) => {
  try {
    const stageIdFromParam = req.params.stageId;
    const { stage_id, type_evaluatie, updates } = req.body;

    // B3.7 The role comes from the login, not from the request: a student cannot give a teacher score
    const role = { student: 'student', stagementor: 'mentor', docent: 'docent' }[req.user.role];
    const ingediend_role = req.body.ingediend_role ? role : undefined;

    const stageId = stageIdFromParam ?? stage_id;

    if (!stageId || !type_evaluatie || !Array.isArray(updates)) {
      return res.status(400).json({ msg: "stage_id/type_evaluatie/updates zijn verplicht" });
    }

    // Vertaling: competentie_code -> competentie_id
    const uniqueCompetentieCodes = Array.from(
      new Set(updates.map((u) => u?.competentie_code).filter(Boolean))
    );

    const competenties = uniqueCompetentieCodes.length
      ? await Competentie.findAll({ where: { code: uniqueCompetentieCodes } })
      : [];

    const competentieByCode = Object.fromEntries(
      competenties.map((c) => [c.code, c])
    );



    const t = await sequelize.transaction();
    try {
      const results = [];

      for (const u of updates) {
        const compCode = u?.competentie_code;
        // B3.7 Everybody can only fill in their own score and feedback
        const only = (allowed, value) => (role === allowed ? value ?? null : null);
        const docentScore = only('docent', u?.score);
        const docentFeedback = only('docent', u?.feedback);
        const feedback_student = only('student', u?.feedback_student);
        const feedback_mentor = only('mentor', u?.feedback_mentor);
        const score_student = only('student', u?.score_student);
        const score_mentor = only('mentor', u?.score_mentor);

        const comp = compCode ? competentieByCode[compCode] : null;
        if (!comp) continue;



        let evaluatie = await Evaluatie.findOne({
          where: {
            stage_id: Number(stageId),
            type_evaluatie,
            competentie_id: comp.competentie_id,
          },
          transaction: t,
        });

        let created = false;
        if (!evaluatie) {
          evaluatie = await Evaluatie.create({
            stage_id: Number(stageId),
            type_evaluatie,
            competentie_id: comp.competentie_id,

            datum_evaluatie: new Date(),
            feedback_docent: docentFeedback,
            score_docent: docentScore ?? null,
            feedback_student,
            score_student,
            feedback_mentor,
            score_mentor,
            ingediend_student: ingediend_role === 'student',
            ingediend_mentor: ingediend_role === 'mentor',
            ingediend_docent: ingediend_role === 'docent',
          }, { transaction: t });
          created = true;
        } else {
          const updatesToApply = { datum_evaluatie: new Date() };
          if (docentScore != null) {
            updatesToApply.score_docent = docentScore;

          }
          if (docentFeedback != null) updatesToApply.feedback_docent = docentFeedback;
          if (score_student != null) updatesToApply.score_student = score_student;
          if (feedback_student != null) updatesToApply.feedback_student = feedback_student;
          if (score_mentor != null) updatesToApply.score_mentor = score_mentor;
          if (feedback_mentor != null) updatesToApply.feedback_mentor = feedback_mentor;
          if (ingediend_role === 'student') updatesToApply.ingediend_student = true;
          if (ingediend_role === 'mentor') updatesToApply.ingediend_mentor = true;
          if (ingediend_role === 'docent') updatesToApply.ingediend_docent = true;
          await evaluatie.update(updatesToApply, { transaction: t });
        }

        results.push({
          competentie_code: compCode,
          competentie_id: comp.competentie_id,
          score: docentScore ?? null,
          score_student,
          score_mentor,
          updated: !created,
        });
      }

      // Bereken totaalpercentage (out of 100) op basis van aantal competenties:
      // normalizedPerCompetentie = (score/5)*100
      // total = (sum(normalizedPerCompetentie)) / N
      const competentiesVoorBerekening = results
        .map((r) => r.competentie_id)
        .filter((id) => id !== null && id !== undefined);

      const uniekeCompetentieIds = Array.from(new Set(competentiesVoorBerekening));
      const N = uniekeCompetentieIds.length;

      let totalPercentage = null;
      if (N > 0) {
        const sumScores = results.reduce((acc, r) => {
          if (r.score === null || r.score === undefined) return acc;
          return acc + (Number(r.score) / 5) * 100;
        }, 0);

        totalPercentage = sumScores / N;

        // Rond af voor nette display
        totalPercentage = Math.round(totalPercentage * 10) / 10;
      }

      // Zodra de docent de finale evaluatie indient is de stage afgerond:
      // de student verschuift dan naar "Afgelopen stages" op het docentdashboard.
      if (ingediend_role === 'docent' && type_evaluatie === 'finale') {
        await Stage.update(
          { status: 'KLAAR' },
          { where: { stage_id: Number(stageId) }, transaction: t }
        );
      }

      await t.commit();
      return res.status(200).json({ msg: "Evaluaties geüpdatet", results, totalPercentage });
    } catch (e) {
      await t.rollback();
      throw e;
    }
  } catch (error) {
    console.error("Error updateEvaluatiesPerCompetentie: ", error);
    return res.status(500).json({ msg: "Something went wrong while updating evaluaties" });
  }
};

export default {
  createEvaluatie,
  getEvaluatieStatus,
  getTussentijdsStatus,
  createEvaluatiesPerCompetentie,
  updateEvaluatiesPerCompetentie,
};




