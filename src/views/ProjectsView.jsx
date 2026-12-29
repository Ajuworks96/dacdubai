'use client';

import Link from 'next/link';
import ProjectCard from '../components/ProjectCard';

export default function ProjectsView({ projects = [], intro }) {
  const lead =
    intro ||
    'DAC Dubai was established with a clear vision: to transform the way businesses display information and advertising through advanced digital display technology. Over the years, we have successfully delivered projects for retail spaces, corporate offices, exhibitions, events, hospitality venues, and public locations across the UAE.';

  return (
    <>
      <section
        className="page-hero dac-animate-up"
        style={{ backgroundImage: 'url("/wp-content/uploads/2026/02/5IpxpYJeZIEqRAaYop9m8.png")' }}
      >
        <div className="dac-container page-hero-inner">
          <div className="dac-breadcrumb">
            <Link href="/">Home</Link>
            <i className="fas fa-chevron-right" style={{ fontSize: '10px' }} aria-hidden="true" />
            <span>Projects</span>
          </div>
          <h1>Projects</h1>
          <p className="page-hero-lead">{lead}</p>
        </div>
      </section>

      <section className="dac-section is-subtle">
        <div className="dac-container">
          <div className="dac-project-grid">
            {projects.map((proj) => (
              <ProjectCard key={proj.slug} project={proj} />
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
