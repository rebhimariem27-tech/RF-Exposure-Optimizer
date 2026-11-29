export const GLOSSARY = {
  sar: { title: 'SAR (débit d’absorption spécifique)', text: 'Puissance absorbée par kilogramme de tissu, en W/kg. C’est la grandeur qui sert à encadrer l’exposition aux ondes radio. Ici, c’est un proxy 1D sur une colonne de tissus, pas la valeur réglementaire en 3D.' },
  delta_t: { title: 'Élévation de température', text: 'Échauffement maximal des tissus à la fin de l’exposition, calculé avec un modèle thermique 1D qui tient compte de la conduction et de l’échange avec l’air.' },
  sinr: { title: 'SINR', text: 'Rapport entre le signal utile et le bruit plus les interférences, en dB. Plus il est élevé, plus la liaison peut transporter de débit.' },
  bitrate: { title: 'Débit', text: 'Estimé à partir du SINR (formule de Shannon plafonnée), de la bande passante et de l’efficacité du planificateur. Il sature quand le SINR est très bon.' },
  membrane: { title: 'Potentiel membranaire (proxy)', text: 'Estimation exploratoire de la variation de tension sur une membrane cellulaire. Ce n’est pas un modèle biologique validé.' },
  pso: { title: 'PSO (essaim de particules)', text: 'Des « particules » explorent les configurations possibles. Chacune est attirée à la fois par sa meilleure position et par la meilleure trouvée par tout l’essaim.' },
  fitness: { title: 'Fitness', text: 'Score à minimiser : somme pondérée des objectifs (SAR, température, membrane, énergie, qualité de service, coût) plus des pénalités si une contrainte est violée.' },
  fraunhofer: { title: 'Distance de Fraunhofer', text: 'Distance minimale (environ 2D²/λ, D étant l’ouverture du réseau) à partir de laquelle le modèle de champ lointain est valable. En dessous, le simulateur refuse de calculer.' },
  directivity: { title: 'Directivité', text: 'Capacité d’un réseau d’antennes à concentrer l’énergie dans une direction. Plus il y a d’antennes, plus le faisceau est étroit et le gain élevé.' },
}
export const TERM_OF = {
  sar10g_w_kg: 'sar', delta_t_max_k: 'delta_t', delta_vm_abs_v: 'membrane', bitrate_mbps: 'bitrate', sinr_db: 'sinr',
}
