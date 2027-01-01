import re
SH=[float(x) for x in re.findall(r"^      \[([\d.]+), ",open('../proj/src/main.js').read(),re.M)]
load('quack','5cbe9f2f',.22);load('shim','11f6b5c0',.25,6,pk=-8);load('cheer','2017d450',.05,pk=-7);load('riser','34b7b0fb',0,1.6,pk=-7);load('boing','02cdb2cf',.08,pk=-9);load('twk','8a029c1b',.05,5,pk=-8);load('drain','8ba62605',.1,4.5,pk=-6);load('knock','a601d40c',0,pk=-3);load('vac','24589064',1.5,3.6,pk=-10);load('bub','e4ab52d8',.85,4,pk=-8);load('horn','c48a6013',.03,pk=-8);load('creak','753a6e24',21.8,23.2,pk=-7);load('acc','f7e30eba',.05,4.9,pk=-7)
for t in SH[1:-2]: c(t,'whB',-8)
c(0,'bigboom',-2);c(0,'boom',-3);c(.15,'bub',-7);c(.5,'quack',-8);c(1.1,'drain',-6);c(1.1,'boom',-5);c(2.92,'thump',-2);c(2.95,'pop',-4)
c(4.26,'pop',2);c(4.26,'bigboom',-4);c(4.3,'drain',-4);[c(5.3+i*.39,'boing',-11) for i in range(3)];c(5.25,'bub',-9);c(6.75,'horn',-4);c(7.05,'horn',-7)
[c(7.85+i*.14,'pop',-10) for i in range(10)];c(9.55,'boom',-4);c(9.6,'bub',-9);c(10.38,'pop',-3);c(10.68,'pop',-3)
c(11.75,'boom',-4);c(11.77,'thump',-3);c(12.7,'boing',-10);[c(14.2+i*.45,'creak',-9) for i in range(2)];c(15.15,'creak',-10);c(15.15,'boom',-7)
c(16.05,'pop',-4);c(16.05,'boom',-7);c(17.25,'quack',-1);c(17.25,'thump',-4);c(18.87,'thump',-2);c(18.9,'pop',-5);c(20.45,'quack',-3);c(20.43,'thump',-4)
c(21.45,'vac',-5);[c(23.2+i*.18,'pop',-6) for i in range(5)];c(23.3,'thump',-6);c(25.05,'boom',-8);[c(25.1+i*.3,'thump',-9) for i in range(3)]
c(26.0,'boom',-3);c(26.05,'shim',-8);c(27.3,'whA',-12);c(29.3,'twk',-9);c(30.15,'boom',-7);c(30.15,'shim',-10)
C+=[(T(31.15)+.36,'knock',-1,0),(T(33.26)+.05,'knock',1,0)];c(32.4,'pop',-10)
c(34.42,'creak',-2);c(34.5,'shim',-8)
m=T(35.35)+.32;C+=[(m,'bigboom',-1,0),(m,'pop',-2,0),(m,'thump',-1,0),(m+.05,'bub',-6,0)]
c(37.25,'boom',-8);c(38.55,'boom',-10);c(40.15,'twk',-11);c(41.9,'boom',-9);c(43.65,'horn',-12);c(45.1,'bub',-12);c(46.2,'shim',-10);c(46.2,'twk',-10);c(47.75,'whA',-14);c(49.45,'boom',-10)
c(50.8,'boom',-8);c(51.6,'shim',-8);c(51.62,'pop',-6);[c(52.6+i*.28,'thump',-8) for i in range(4)];c(52.55,'boing',-11)
c(54.55,'thump',0);c(54.05,'pop',-7);[c(55.5+i*.09,'pop',-6) for i in range(8)];c(56.25,'boom',-5);c(56.95,'twk',-11);c(58.05,'boom',-5);c(58.1,'shim',-7);c(59.35,'boom',-5);c(59.4,'twk',-8)
c(60.6,'cheer',-12);c(60.6,'boom',-5);c(62.0,'horn',-4);c(62.25,'horn',-6);c(63.15,'acc',-6);[c(63.2+i*.26,'thump',-6) for i in range(9)];c(64.5,'cheer',-8);c(64.5,'boom',-4);c(65.65,'creak',-5);c(65.9,'thump',-6)
c(67.85,'boom',-7);[c(67.9+i*.35,'thump',-10) for i in range(3)];C+=[(T(69.3)+.75,'pop',-3,0),(T(69.3)+.76,'boom',-7,0)];c(70.85,'whA',-13);c(72.35,'boom',-6);c(73.4,'boom',-9);c(74.5,'boom',-7)
g=T(75.72)+.55;C+=[(g,'knock',5,0),(g,'bigboom',0,0),(g,'thump',0,0)]
c(77.6,'whA',-9);c(77.65,'bub',-7)
XB=40.0;YB=60.4
DP=[(31.1,.3,0,.0),(35.35,.4,0,.0),(73.5,.4,0,.0),(75.5,.6,0,.0)]
