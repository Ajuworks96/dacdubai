import { Link } from 'react-router-dom';
import { decodeHtmlEntities } from '../utils/wpContentParser';
import { handleWpImageError, toMirroredAssetUrl } from '../utils/wpUrl';

function pickProjectSummary(project) {
  const title = decodeHtmlEntities(project?.title || '').trim();
  const paras = (project?.paragraphs || []).map((p) => decodeHtmlEntities(p).trim()).filter(Boolean);
  const rich = paras.find(
    (p) =>
      p.length > 28 &&
      p.toLowerCase() !== title.toLowerCase() &&
      !/^\d+(\.\d+)?\s*(square[-\s]?meter|meter[-\s]?square|sqm|m2)$/i.test(p)
  );
  return (
    rich ||
    `Custom digital LED display engineered and installed by DAC Dubai for ${title || 'enterprise applications'}.`
  );
}

function pickProjectBadge(project) {
  const paras = (project?.paragraphs || []).map((p) => decodeHtmlEntities(p).trim()).filter(Boolean);
  const shortSpec = paras.find(
    (p, idx) =>
      p.length <= 42 &&
      (idx > 0 || /\d+(\.\d+)?\s*(square[-\s]?meter|meter[-\s]?square|sqm|m2)/i.test(p))
  );
  if (shortSpec) return shortSpec;
  const combined = paras.join(' ');
  const sqmMatch = combined.match(/(\d+(?:\.\d+)?\s*(?:square[-\s]?meters?|meter[-\s]?square|sqm))/i);
  if (sqmMatch) return sqmMatch[1];
  const pitchMatch = combined.match(/\b(P\d+(?:\.\d+)?)\b/);
  if (pitchMatch) return `${pitchMatch[1]} LED Display`;
  return 'UAE Installation';
}

export default function ProjectCard({ project }) {
  if (!project) return null;
  const title = decodeHtmlEntities(project.title);
  const imgSrc = project.featuredImage ? toMirroredAssetUrl(project.featuredImage) : '';
  const summary = pickProjectSummary(project);
  const badge = pickProjectBadge(project);

  return (
    <Link to={`/project/${project.slug}/`} className="dac-project-card">
      <div className="dac-project-card__media">
        {imgSrc ? (
          <img
            src={imgSrc}
            alt={title}
            loading="eager"
            decoding="async"
            onError={(e) => handleWpImageError(e, project.featuredImage)}
          />
        ) : null}
        {badge ? <span className="dac-project-card__badge">{badge}</span> : null}
      </div>

      <div className="dac-project-card__body">
        <h3 className="dac-project-card__title">{title}</h3>
        <p className="dac-project-card__excerpt">{summary}</p>
        <div className="dac-project-card__footer">
          <span>View Project</span>
          <span className="dac-project-card__arrow" aria-hidden="true">
            <i className="fas fa-arrow-right" />
          </span>
        </div>
      </div>
    </Link>
  );
}
