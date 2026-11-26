import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { fetchAllProjects, fetchProjectBySlug } from '../services/wpApi';
import { applyPageSeo } from '../utils/seo';
import { handleWpImageError, toCssBgFallback, toMirroredAssetUrl } from '../utils/wpUrl';
import { decodeHtmlEntities } from '../utils/wpContentParser';
import Lightbox from '../components/Lightbox';
import ProjectCard from '../components/ProjectCard';

export default function ProjectDetailPage() {
  const { slug } = useParams();
  const [project, setProject] = useState(null);
  const [others, setOthers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [lightboxIdx, setLightboxIdx] = useState(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([fetchProjectBySlug(slug), fetchAllProjects()]).then(([current, all]) => {
      if (!active) return;
      setProject(current);
      setOthers((all || []).filter((p) => p.slug !== current?.slug).slice(0, 3));
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [slug]);

  useEffect(() => {
    if (project?.title) {
      applyPageSeo({
        title: project.seo?.title || `${decodeHtmlEntities(project.title)} – Projects – DAC Dubai`,
        description: project.seo?.description || project.paragraphs?.[0] || '',
        canonicalPath: `/project/${project.slug}/`,
        image: project.seo?.ogImage || project.featuredImage,
        noindex: project.seo?.noindex,
      });
    }
  }, [project]);

  if (loading) {
    return (
      <section className="dac-section" style={{ textAlign: 'center', minHeight: '420px' }}>
        <div className="dac-container">
          <p style={{ color: 'var(--dac-blue)', fontWeight: 600 }}>Loading project…</p>
        </div>
      </section>
    );
  }

  if (!project) {
    return (
      <section className="dac-section" style={{ textAlign: 'center', minHeight: '420px' }}>
        <div className="dac-container">
          <h1>Project Not Found</h1>
          <Link to="/projects/" className="dac-btn dac-btn-primary">
            View All Projects
          </Link>
        </div>
      </section>
    );
  }

  const galleryImgs = (project.images || []).map((src, idx) => ({
    src: toMirroredAssetUrl(src),
    rawSrc: src,
    alt: `${project.title} ${idx + 1}`,
  }));

  return (
    <>
      <section
        className="page-hero dac-animate-up"
        style={
          project.featuredImage
            ? { backgroundImage: toCssBgFallback(project.featuredImage) }
            : undefined
        }
      >
        <div className="dac-container page-hero-inner">
          <div className="dac-breadcrumb">
            <Link to="/">Home</Link>
            <i className="fas fa-chevron-right" style={{ fontSize: '10px' }} aria-hidden="true" />
            <Link to="/projects/">Projects</Link>
            <i className="fas fa-chevron-right" style={{ fontSize: '10px' }} aria-hidden="true" />
            <span>{project.title}</span>
          </div>
          <h1>{decodeHtmlEntities(project.title)}</h1>
          {project.paragraphs?.[1] ? (
            <span className="dac-badge" style={{ background: 'rgba(255,255,255,0.16)', color: '#fff', fontSize: '14px', padding: '6px 14px' }}>
              Display Area: {decodeHtmlEntities(project.paragraphs[1])}
            </span>
          ) : null}
        </div>
      </section>

      <section className="dac-section">
        <div className="dac-container">
          <div className="dac-split">
            <div className="dac-media-frame">
              {galleryImgs[0] ? (
                <img
                  src={galleryImgs[0].src}
                  alt={galleryImgs[0].alt}
                  style={{ cursor: 'pointer' }}
                  onError={(e) => handleWpImageError(e, galleryImgs[0].rawSrc)}
                  onClick={() => setLightboxIdx(0)}
                />
              ) : null}
            </div>

            <div className="dac-split-col">
              <h2>Project Overview</h2>
              {(project.paragraphs || []).map((p, idx) => (
                <p key={idx}>{decodeHtmlEntities(p)}</p>
              ))}
              {project.specs?.length > 0 ? (
                <ul className="dac-checklist">
                  {project.specs.map((sp, i) => (
                    <li key={i}>
                      <i className="fas fa-check-circle" aria-hidden="true" />
                      <span>{decodeHtmlEntities(sp)}</span>
                    </li>
                  ))}
                </ul>
              ) : null}
              <div className="dac-btn-group" style={{ marginTop: '10px' }}>
                <Link to="/contact-us/" className="dac-btn dac-btn-primary">
                  Request Similar Installation
                </Link>
                <Link to="/projects/" className="dac-btn dac-btn-outline">
                  All Projects
                </Link>
              </div>
            </div>
          </div>

          {galleryImgs.length > 1 ? (
            <div style={{ marginTop: '44px' }}>
              <h3 className="dac-section-heading">Project Photos</h3>
              <div className="dac-gallery-grid">
                {galleryImgs.map((img, i) => (
                  <button
                    key={img.src}
                    type="button"
                    className="dac-gallery-item"
                    onClick={() => setLightboxIdx(i)}
                  >
                    <img
                      src={img.src}
                      alt={img.alt}
                      loading="lazy"
                      onError={(e) => handleWpImageError(e, img.rawSrc)}
                    />
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </section>

      {others.length > 0 ? (
        <section className="dac-section is-subtle">
          <div className="dac-container">
            <h2 className="dac-section-heading">More Completed Projects</h2>
            <div className="dac-project-grid">
              {others.map((o) => (
                <ProjectCard key={o.slug} project={o} />
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <Lightbox
        images={galleryImgs}
        index={lightboxIdx}
        onClose={() => setLightboxIdx(null)}
        onChange={setLightboxIdx}
      />
    </>
  );
}
