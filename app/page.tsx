import styles from './page.module.css';

const services = [
  ['Hello World', 'Minimal admin demo for the first Docker Hub publish'],
  ['GitHub Actions', 'Build and push on every branch update'],
  ['Docker Hub', 'Target image registry for the server pull flow'],
  ['Deployment', 'Ready for the first server pull test'],
];

export default function AdminDashboard() {
  return (
    <main className={styles.container}>
      <div className={styles.card}>
        <h1 className={styles.title}>TMS Admin</h1>
        <p className={styles.subtitle}>Hello World demo for tms-admin</p>

        <section className={styles.statusSection}>
          <h2>Demo Status @@@@</h2>
          <div className={styles.statusBadge}>Ready for GitHub Actions</div>
        </section>

        <section className={styles.infoSection}>
          <h2>Build Targets</h2>
          <div className={styles.serviceGrid}>
            {services.map(([title, description]) => (
              <div className={styles.serviceCard} key={title}>
                <strong>{title}</strong>
                <small>{description}</small>
              </div>
            ))}
          </div>
        </section>

        <footer className={styles.footer}>
          <small>Build this image with GitHub Actions and publish it to Docker Hub.</small>
        </footer>
      </div>
    </main>
  );
}
