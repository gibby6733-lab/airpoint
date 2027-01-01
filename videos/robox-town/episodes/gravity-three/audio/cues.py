import re
SH=[float(x) for x in re.findall(r"^      \[([\d.]+), ",open('../proj/src/main.js').read(),re.M)]
load('quack','5cbe9f2f',.22);load('shim','11f6b5c0',.25,6,pk=-8);load('cheer','2017d450',.05,pk=-7);load('riser','34b7b0fb',0,1.6,pk=-7);load('boing','02cdb2cf',.08,pk=-9);load('twk','8a029c1b',.05,5,pk=-8);load('bell','7308e2f0',.45,pk=-5);load('tick','10b25c6c',0,.2,pk=-6);load('up','366b1ce2',.05,pk=-9);load('down','9fcf72e8',0,pk=-9);load('squish','1fbd4f9f',.04,pk=-5);load('moo','8baaa0dc',2.0,4.2,pk=-8);load('wind','93ea852a',2,9,pk=-10)
for t in SH[1:-2]: c(t,'whB',-8)
c(0,'bigboom',-2);c(0,'boom',-3);c(.1,'up',-8);c(.55,'quack',-7);c(1.2,'thump',-3);c(1.25,'pop',-5)
[c(2.5+i*.25,'tick',-4) for i in range(2)];c(2.97,'bell',-5);c(2.97,'boom',-4);c(3.78,'pop',-4);c(3.9,'up',-10)
[c(4.8+i*.24,'tick',-3) for i in range(4)];c(5.9,'pop',-5);[c(5.9+i*.16,'thump',-9) for i in range(8)];c(7.6,'thump',-4);c(8.0,'up',-9);c(8.95,'thump',-4);c(9.0,'boing',-10)
c(10.95,'pop',-4);c(12.0,'boom',-4);c(12.0,'boing',-8);c(13.6,'boom',-4);c(13.62,'thump',-3);c(14.5,'boing',-11)
c(16.55,'up',-5);c(16.55,'squish',-5);c(16.6,'pop',-5);c(18.25,'bell',-10);c(18.3,'pop',-5);c(19.25,'down',-5);c(20.2,'squish',1);c(20.2,'bigboom',-5);c(20.2,'thump',-1);c(20.6,'squish',-7)
c(21.3,'pop',-4);c(21.3,'boom',-7);c(22.45,'quack',-1);c(22.45,'thump',-4);c(24.0,'whA',-10);c(24.3,'quack',-5);c(25.1,'pop',-4);c(25.3,'boing',-9);c(25.9,'quack',-5);c(25.8,'thump',-5)
c(27.3,'moo',-5);c(28.8,'thump',-4);c(29.6,'moo',-2);c(29.6,'wind',-12)
c(30.9,'boom',-7);[c(31.0+i*.25,'tick',-5) for i in range(3)];c(31.82,'bell',-1);c(31.82,'bigboom',-5)
m=T(33.0)+.35;C+=[(m,'thump',-4,0),(m+.1,'up',-7,0)]
c(34.5,'bigboom',-4);c(34.5,'thump',-1);c(35.7,'twk',-10);c(36.45,'up',-4);c(36.45,'whA',-9);c(37.35,'thump',-2);c(37.95,'pop',-3);c(38.4,'squish',-5);c(38.4,'boom',-6)
c(39.4,'whA',-9);c(40.2,'whA',-10);c(40.4,'moo',-3);c(41.65,'pop',-4);[c(41.7+i*.25,'tick',-5) for i in range(4)];c(42.8,'up',-3);c(42.8,'whA',-8);c(42.85,'boom',-5)
c(44.05,'shim',-7);c(44.05,'wind',-9);c(45.7,'twk',-9);c(47.5,'shim',-10);c(47.5,'pop',-9);c(49.55,'boom',-8);c(49.55,'twk',-7)
c(50.7,'wind',-9);c(51.15,'whA',-9);c(52.2,'shim',-13);c(53.5,'whA',-12);[c(54.78+i*.33,'whB',-6) for i in range(3)];[c(55.8+i*.25,'tick',-3) for i in range(5)]
c(58.1,'pop',-3);c(58.1,'boom',-4);[c(58.3+i*.25,'tick',-3) for i in range(4)];c(59.45,'riser',-7);c(59.5,'boom',-6)
c(61.05,'bell',-4);c(61.05,'bigboom',-3);c(61.3,'down',-4);c(61.3,'whA',-8);c(62.75,'whA',-7);c(62.8,'shim',-5);c(63.8,'twk',-7);c(63.8,'boom',-8);c(65.0,'wind',-10);c(66.0,'shim',-10)
c(67.2,'twk',-10);c(69.25,'bell',-9);c(69.25,'boom',-6);c(70.55,'boing',-10);c(71.62,'cheer',-19);c(71.3,'whA',-12);c(71.65,'boom',-12);c(73.0,'quack',-10);c(72.85,'boing',-9);c(74.3,'down',-7);c(75.38,'squish',-2);c(75.38,'pop',-3);c(75.45,'cheer',-10)
[c(77.35+i*.12,'thump',-5) for i in range(5)];c(77.4,'boom',-5);[c(79.15+i*.28,'pop',-8) for i in range(4)];c(80.45,'boom',-8)
b=T(81.35)+.42;C+=[(b,'bigboom',-2,0),(b,'pop',-3,0),(b,'thump',-2,0)]
c(82.7,'boom',-6);c(83.5,'twk',-9);c(85.1,'boom',-6)
g=T(85.9)+.62;C+=[(g,'bigboom',0,0),(g,'shim',-5,0),(g+.05,'twk',-7,0)]
c(88.0,'whA',-8);c(88.02,'up',-9)
XB=43.9;YB=69.0
DP=[(33.0,.3,0,.0),(64.65,.4,0,.0),(81.35,.4,0,.0),(85.9,.6,0,.0)]
