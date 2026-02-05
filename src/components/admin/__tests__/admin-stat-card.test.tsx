import { render, screen } from '@testing-library/react';
import { AdminStatCard } from '../admin-stat-card';

describe('AdminStatCard', () => {
  it('renders title and value correctly', () => {
    render(<AdminStatCard title="Users" value={100} />);
    expect(screen.getByText('Users')).toBeInTheDocument();
    expect(screen.getByText('100')).toBeInTheDocument();
  });

  it('renders description when provided', () => {
    render(<AdminStatCard title="Users" value={100} description="Total users" />);
    expect(screen.getByText('Total users')).toBeInTheDocument();
  });

  it('does not render description when not provided', () => {
    render(<AdminStatCard title="Users" value={100} />);
    expect(screen.queryByText('Total users')).not.toBeInTheDocument();
  });

  it('renders icon when provided', () => {
    const Icon = () => <span>ICON</span>;
    render(<AdminStatCard title="Users" value={100} icon={<Icon />} />);
    expect(screen.getByText('ICON')).toBeInTheDocument();
  });

  it('does not render icon when not provided', () => {
    render(<AdminStatCard title="Users" value={100} />);
    expect(screen.queryByText('ICON')).not.toBeInTheDocument();
  });
});
